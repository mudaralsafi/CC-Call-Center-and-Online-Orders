import type { CCConfig } from './schema';

/**
 * defaultConfig — the approved City Center content and styling, as data.
 *
 * This is the ONLY place default copy, prices, areas, menu structure, colours and type
 * live. Components never hardcode any of it. The admin interface edits this shape and the
 * config adapter persists it; the backend can replace menu/price/area data at runtime
 * (see INTEGRATION.md) without touching a component.
 *
 * Prices are whole IQD. Both languages carry the same keys — see CUSTOMIZATION-MAP.md.
 */
export const defaultConfig: CCConfig = {
  "version": 1,
  "schemaVersion": 1,
  "updatedAt": "2026-09-08",
  "locale": {
    "default": "ar",
    "available": [
      "ar",
      "en"
    ],
    "forceWesternDigits": true
  },
  "brand": {
    "name": {
      "ar": "ستي سنتر",
      "en": "City Center"
    },
    "logo": "assets/logo-tight.png",
    "logoWide": "assets/logo.png",
    "currency": {
      "ar": "د.ع",
      "en": "IQD"
    },
    "accent": "#ec3013"
  },
  "theme": {
    "colors": {
      "bg": "#f3f2f2",
      "surface": "#ffffff",
      "ink": "#201e1d",
      "accent": "#ec3013",
      "accentInk": "#ffffff",
      "divider": "color-mix(in srgb, #201e1d 40%, transparent)",
      "mutedText": "#6c6767",
      "disabled": "#d7d3d3",
      "posterInk": "#ffffff"
    },
    "type": {
      "headingFamily": "'Noto Kufi Arabic', system-ui, sans-serif",
      "bodyFamily": "'IBM Plex Sans Arabic', system-ui, sans-serif",
      "headingWeight": 800,
      "bodyWeight": 400,
      "headingLetterSpacing": "0",
      "baseSize": "13px",
      "bodyLineHeight": 1.6,
      "scale": {
        "h1": "38px",
        "h2": "22px",
        "h3": "21px",
        "h4": "17px",
        "h5": "15px",
        "h6": "11px"
      }
    },
    "radius": {
      "md": "0px",
      "pill": "0px"
    },
    "shadows": {
      "sm": "none",
      "md": "none",
      "lg": "none"
    },
    "spacing": {
      "screenPadding": "16px",
      "sectionGap": "10px",
      "ruleWeight": "2px",
      "hairline": "1px"
    },
    "frame": {
      "maxWidth": "430px",
      "showSideRules": true
    }
  },
  "features": {
    "delivery": true,
    "pickup": false,
    "curbside": false,
    "search": true,
    "poster": true,
    "featuredBanner": true,
    "upsell": true,
    "promoCodes": true,
    "scheduledOrders": false,
    "cardPayment": false,
    "tipping": false,
    "loyalty": false,
    "orderTracking": false,
    "guestCheckout": true,
    "kitchenNotes": true,
    "savedAddresses": true
  },
  "ordering": {
    "minOrder": 0,
    "freeDeliveryOver": 0,
    "addonMax": 10,
    "itemNoteMaxLength": 150,
    "orderNoteMaxLength": 150,
    "openingHours": {
      "open": "11:00",
      "close": "02:00"
    },
    "busyMessage": ""
  },
  "payment": {
    "methods": [
      {
        "key": "payment.cash",
        "label": {
          "ar": "نقداً عند التوصيل",
          "en": "Cash on delivery"
        },
        "enabled": true,
        "note": null
      },
      {
        "key": "payment.card",
        "label": {
          "ar": "بطاقة",
          "en": "Card payment"
        },
        "enabled": false,
        "note": {
          "ar": "قريباً",
          "en": "Soon"
        }
      }
    ],
    "promo": {
      "key": "promo.launch",
      "code": "CENTER10",
      "percent": 10,
      "enabled": true,
      "startAt": null,
      "endAt": null
    }
  },
  "sections": {
    "splash": {
      "key": "splash",
      "enabled": false,
      "order": 1,
      "status": "not-in-approved-design",
      "note": "Brand splash. Not part of the approved design; disabled by default."
    },
    "header": {
      "key": "header",
      "enabled": true,
      "order": 2,
      "status": "live"
    },
    "home.poster": {
      "key": "home.poster",
      "enabled": true,
      "order": 3,
      "status": "live",
      "promotional": true,
      "startAt": null,
      "endAt": null
    },
    "home.deliveryBar": {
      "key": "home.deliveryBar",
      "enabled": true,
      "order": 4,
      "status": "live"
    },
    "home.featured": {
      "key": "home.featured",
      "enabled": true,
      "order": 5,
      "status": "live",
      "itemKey": "item.city-center-platter",
      "promotional": true,
      "startAt": null,
      "endAt": null
    },
    "home.search": {
      "key": "home.search",
      "enabled": true,
      "order": 6,
      "status": "live"
    },
    "home.categoryNav": {
      "key": "home.categoryNav",
      "enabled": true,
      "order": 7,
      "status": "live"
    },
    "home.itemList": {
      "key": "home.itemList",
      "enabled": true,
      "order": 8,
      "status": "live",
      "orderable": false
    },
    "categories.page": {
      "key": "categories.page",
      "enabled": true,
      "order": 9,
      "status": "live"
    },
    "item.page": {
      "key": "item.page",
      "enabled": true,
      "order": 10,
      "status": "live"
    },
    "item.modifiers": {
      "key": "item.modifiers",
      "enabled": true,
      "order": 11,
      "status": "live"
    },
    "item.notes": {
      "key": "item.notes",
      "enabled": true,
      "order": 12,
      "status": "live"
    },
    "item.actionBar": {
      "key": "item.actionBar",
      "enabled": true,
      "order": 13,
      "status": "live"
    },
    "cart.lines": {
      "key": "cart.lines",
      "enabled": true,
      "order": 14,
      "status": "live"
    },
    "cart.orderNote": {
      "key": "cart.orderNote",
      "enabled": true,
      "order": 15,
      "status": "live"
    },
    "cart.upsell": {
      "key": "cart.upsell",
      "enabled": true,
      "order": 16,
      "status": "live"
    },
    "cart.promo": {
      "key": "cart.promo",
      "enabled": true,
      "order": 17,
      "status": "live",
      "promotional": true,
      "startAt": null,
      "endAt": null
    },
    "cart.summary": {
      "key": "cart.summary",
      "enabled": true,
      "order": 18,
      "status": "live"
    },
    "cart.actionBar": {
      "key": "cart.actionBar",
      "enabled": true,
      "order": 19,
      "status": "live"
    },
    "checkout.eta": {
      "key": "checkout.eta",
      "enabled": true,
      "order": 20,
      "status": "live"
    },
    "checkout.address": {
      "key": "checkout.address",
      "enabled": true,
      "order": 21,
      "status": "live"
    },
    "checkout.time": {
      "key": "checkout.time",
      "enabled": true,
      "order": 22,
      "status": "live"
    },
    "checkout.payment": {
      "key": "checkout.payment",
      "enabled": true,
      "order": 23,
      "status": "live"
    },
    "checkout.lines": {
      "key": "checkout.lines",
      "enabled": true,
      "order": 24,
      "status": "live"
    },
    "checkout.totals": {
      "key": "checkout.totals",
      "enabled": true,
      "order": 25,
      "status": "live"
    },
    "confirm.page": {
      "key": "confirm.page",
      "enabled": true,
      "order": 26,
      "status": "live"
    },
    "area.saved": {
      "key": "area.saved",
      "enabled": true,
      "order": 27,
      "status": "live"
    },
    "area.picker": {
      "key": "area.picker",
      "enabled": true,
      "order": 28,
      "status": "live"
    },
    "address.map": {
      "key": "address.map",
      "enabled": true,
      "order": 29,
      "status": "live"
    },
    "address.form": {
      "key": "address.form",
      "enabled": true,
      "order": 30,
      "status": "live"
    },
    "orders.page": {
      "key": "orders.page",
      "enabled": true,
      "order": 31,
      "status": "live"
    },
    "account.page": {
      "key": "account.page",
      "enabled": true,
      "order": 32,
      "status": "live"
    },
    "auth.signin": {
      "key": "auth.signin",
      "enabled": true,
      "order": 33,
      "status": "live"
    },
    "auth.password": {
      "key": "auth.password",
      "enabled": true,
      "order": 34,
      "status": "live"
    },
    "bottomNav": {
      "key": "bottomNav",
      "enabled": true,
      "order": 35,
      "status": "live"
    },
    "cartBar": {
      "key": "cartBar",
      "enabled": true,
      "order": 36,
      "status": "live"
    },
    "orderTracking": {
      "key": "orderTracking",
      "enabled": false,
      "order": 37,
      "status": "not-in-approved-design",
      "note": "Live tracking after checkout. Not designed yet."
    },
    "hamburgerMenu": {
      "key": "hamburgerMenu",
      "enabled": false,
      "order": 38,
      "status": "not-in-approved-design",
      "note": "The approved design navigates with the bottom bar; there is no hamburger menu."
    },
    "footer": {
      "key": "footer",
      "enabled": false,
      "order": 39,
      "status": "not-in-approved-design",
      "note": "The approved design has no footer."
    }
  },
  "assets": {
    "home.hero": {
      "src": "",
      "srcMobile": "",
      "alt": {
        "ar": "طبق ستي سنتر",
        "en": "City Center platter"
      },
      "focal": "center"
    },
    "brand.logo": {
      "src": "assets/logo-tight.png",
      "alt": {
        "ar": "ستي سنتر",
        "en": "City Center"
      },
      "focal": "center"
    }
  },
  "copy": {
    "ar": {},
    "en": {}
  },
  "areas": [
    {
      "key": "area.hay-al-jamiaa",
      "name": {
        "ar": "حي الجامعة",
        "en": "Hay Al-Jamiaa"
      },
      "deliveryFee": 1000,
      "deliveryMinutes": 30,
      "enabled": true,
      "order": 1
    },
    {
      "key": "area.hay-al-asri",
      "name": {
        "ar": "الحي العصري",
        "en": "Hay Al-Asri"
      },
      "deliveryFee": 1500,
      "deliveryMinutes": 40,
      "enabled": true,
      "order": 2
    },
    {
      "key": "area.al-majmoua-al-thaqafiya",
      "name": {
        "ar": "المجموعة الثقافية",
        "en": "Al-Majmoua Al-Thaqafiya"
      },
      "deliveryFee": 2000,
      "deliveryMinutes": 45,
      "enabled": true,
      "order": 3
    },
    {
      "key": "area.hay-al-dhubbat",
      "name": {
        "ar": "حي الضباط",
        "en": "Hay Al-Dhubbat"
      },
      "deliveryFee": 1500,
      "deliveryMinutes": 35,
      "enabled": true,
      "order": 4
    },
    {
      "key": "area.al-zuhour",
      "name": {
        "ar": "الزهور",
        "en": "Al-Zuhour"
      },
      "deliveryFee": 2000,
      "deliveryMinutes": 50,
      "enabled": true,
      "order": 5
    }
  ],
  "categories": [
    {
      "key": "category.rizo-center",
      "name": {
        "ar": "ريزو سنتر",
        "en": "Rizo Center"
      },
      "short": {
        "ar": "ريزو",
        "en": "Rizo"
      },
      "enabled": true,
      "order": 1,
      "image": "category.rizo-center"
    },
    {
      "key": "category.fried-chicken-center",
      "name": {
        "ar": "كنتاكي سنتر",
        "en": "Fried Chicken Center"
      },
      "short": {
        "ar": "كنتاكي",
        "en": "Chicken"
      },
      "enabled": true,
      "order": 2,
      "image": "category.fried-chicken-center"
    },
    {
      "key": "category.sandwiches-center",
      "name": {
        "ar": "الساندويتشات سنتر",
        "en": "Sandwiches Center"
      },
      "short": {
        "ar": "ساندويتش",
        "en": "Sandwich"
      },
      "enabled": true,
      "order": 3,
      "image": "category.sandwiches-center"
    },
    {
      "key": "category.burger-center",
      "name": {
        "ar": "برجر سنتر",
        "en": "Burger Center"
      },
      "short": {
        "ar": "برجر",
        "en": "Burger"
      },
      "enabled": true,
      "order": 4,
      "image": "category.burger-center"
    },
    {
      "key": "category.shawarma-center",
      "name": {
        "ar": "شاورما سنتر",
        "en": "Shawarma Center"
      },
      "short": {
        "ar": "شاورما",
        "en": "Shawarma"
      },
      "enabled": true,
      "order": 5,
      "image": "category.shawarma-center"
    },
    {
      "key": "category.escalope-center",
      "name": {
        "ar": "سكالوب سنتر",
        "en": "Escalope Center"
      },
      "short": {
        "ar": "سكالوب",
        "en": "Escalope"
      },
      "enabled": true,
      "order": 6,
      "image": "category.escalope-center"
    },
    {
      "key": "category.italian-center",
      "name": {
        "ar": "ايطالي سنتر",
        "en": "Italian Center"
      },
      "short": {
        "ar": "إيطالي",
        "en": "Italian"
      },
      "enabled": true,
      "order": 7,
      "image": "category.italian-center"
    },
    {
      "key": "category.hot-dog-center",
      "name": {
        "ar": "هوت دوج سنتر",
        "en": "Hot Dog Center"
      },
      "short": {
        "ar": "هوت دوج",
        "en": "Hot dog"
      },
      "enabled": true,
      "order": 8,
      "image": "category.hot-dog-center"
    },
    {
      "key": "category.platters-center",
      "name": {
        "ar": "اطباق سنتر",
        "en": "Platters Center"
      },
      "short": {
        "ar": "أطباق",
        "en": "Platters"
      },
      "enabled": true,
      "order": 9,
      "image": "category.platters-center"
    },
    {
      "key": "category.mezze-center",
      "name": {
        "ar": "المقبلات سنتر",
        "en": "Mezze Center"
      },
      "short": {
        "ar": "المقبلات",
        "en": "Mezze"
      },
      "enabled": true,
      "order": 10,
      "image": "category.mezze-center"
    },
    {
      "key": "category.kids-center",
      "name": {
        "ar": "اطفال سنتر",
        "en": "Kids Center"
      },
      "short": {
        "ar": "أطفال",
        "en": "Kids"
      },
      "enabled": true,
      "order": 11,
      "image": "category.kids-center"
    },
    {
      "key": "category.sides-center",
      "name": {
        "ar": "الاضافات سنتر",
        "en": "Sides Center"
      },
      "short": {
        "ar": "إضافات",
        "en": "Sides"
      },
      "enabled": true,
      "order": 12,
      "image": "category.sides-center"
    },
    {
      "key": "category.cold-drinks-center",
      "name": {
        "ar": "المشروبات الباردة سنتر",
        "en": "Cold Drinks Center"
      },
      "short": {
        "ar": "مشروبات",
        "en": "Drinks"
      },
      "enabled": true,
      "order": 13,
      "image": "category.cold-drinks-center"
    }
  ],
  "modifierGroups": [
    {
      "key": "group.spicy",
      "name": {
        "ar": "النوع",
        "en": "Style"
      },
      "type": "one",
      "required": true,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.spicy.regular",
          "name": {
            "ar": "عادي",
            "en": "Regular"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.spicy.spicy",
          "name": {
            "ar": "سبايسي",
            "en": "Spicy"
          },
          "price": 0,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.kfc",
      "name": {
        "ar": "الإضافات",
        "en": "Extras"
      },
      "type": "many",
      "required": false,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.kfc.fried-chicken-piece",
          "name": {
            "ar": "قطعة كنتاكي",
            "en": "Fried chicken piece"
          },
          "price": 2500,
          "enabled": true
        },
        {
          "key": "opt.kfc.chicken-strip",
          "name": {
            "ar": "قطعة ستربس",
            "en": "Chicken strip"
          },
          "price": 2000,
          "enabled": true
        },
        {
          "key": "opt.kfc.garlic-sauce",
          "name": {
            "ar": "ثومية",
            "en": "Garlic sauce"
          },
          "price": 500,
          "enabled": true
        },
        {
          "key": "opt.kfc.coleslaw",
          "name": {
            "ar": "كولسلو",
            "en": "Coleslaw"
          },
          "price": 500,
          "enabled": true
        },
        {
          "key": "opt.kfc.cool-sauce",
          "name": {
            "ar": "صلصة باردة",
            "en": "Cool sauce"
          },
          "price": 500,
          "enabled": true
        },
        {
          "key": "opt.kfc.spicy-sauce",
          "name": {
            "ar": "صلصة سبايسي",
            "en": "Spicy sauce"
          },
          "price": 500,
          "enabled": true
        },
        {
          "key": "opt.kfc.5-chicken-buns",
          "name": {
            "ar": "صمون كنتاكي 5 قطع",
            "en": "5 chicken buns"
          },
          "price": 500,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.drink",
      "name": {
        "ar": "المشروب",
        "en": "Drink"
      },
      "type": "one",
      "required": true,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.drink.pepsi",
          "name": {
            "ar": "بيبسي",
            "en": "Pepsi"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.drink.diet-pepsi",
          "name": {
            "ar": "بيبسي دايت",
            "en": "Diet Pepsi"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.drink.7up",
          "name": {
            "ar": "سفن اب",
            "en": "7UP"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.drink.mirinda",
          "name": {
            "ar": "ميراندا",
            "en": "Mirinda"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.drink.water",
          "name": {
            "ar": "مياه",
            "en": "Water"
          },
          "price": 0,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.egg",
      "name": {
        "ar": "الإضافات",
        "en": "Extras"
      },
      "type": "many",
      "required": false,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.egg.egg",
          "name": {
            "ar": "بيض",
            "en": "Egg"
          },
          "price": 500,
          "enabled": true
        },
        {
          "key": "opt.egg.cheese",
          "name": {
            "ar": "جبن",
            "en": "Cheese"
          },
          "price": 500,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.ssauce",
      "name": {
        "ar": "الإضافات",
        "en": "Extras"
      },
      "type": "many",
      "required": false,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.ssauce.spicy-sauce",
          "name": {
            "ar": "صلصة سبايسي",
            "en": "Spicy sauce"
          },
          "price": 500,
          "enabled": true
        },
        {
          "key": "opt.ssauce.cool-sauce",
          "name": {
            "ar": "صلصة باردة",
            "en": "Cool sauce"
          },
          "price": 500,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.bbq",
      "name": {
        "ar": "الإضافات",
        "en": "Extras"
      },
      "type": "many",
      "required": false,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.bbq.extra-bbq-sauce",
          "name": {
            "ar": "صلصة باربيكيو إضافية",
            "en": "Extra BBQ sauce"
          },
          "price": 500,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.chzm",
      "name": {
        "ar": "الإضافات",
        "en": "Extras"
      },
      "type": "many",
      "required": false,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.chzm.extra-cheese",
          "name": {
            "ar": "جبنة إضافية",
            "en": "Extra cheese"
          },
          "price": 2000,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.chzl",
      "name": {
        "ar": "الإضافات",
        "en": "Extras"
      },
      "type": "many",
      "required": false,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.chzl.extra-cheese",
          "name": {
            "ar": "جبنة إضافية",
            "en": "Extra cheese"
          },
          "price": 3000,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.mz1",
      "name": {
        "ar": "اختر نوع المقبلات",
        "en": "Choose a mezze"
      },
      "type": "one",
      "required": true,
      "max": null,
      "enabled": true,
      "options": [
        {
          "key": "opt.mz1.hummus",
          "name": {
            "ar": "حمص",
            "en": "Hummus"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.tabbouleh",
          "name": {
            "ar": "تبولة",
            "en": "Tabbouleh"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.fattah",
          "name": {
            "ar": "فتة",
            "en": "Fattah"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.aubergine-dip",
          "name": {
            "ar": "بيتنجانية",
            "en": "Aubergine dip"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.russian-salad",
          "name": {
            "ar": "سلطة روسية",
            "en": "Russian salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.pasta-salad",
          "name": {
            "ar": "معكرونة",
            "en": "Pasta salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.sweet-cabbage-salad",
          "name": {
            "ar": "لهانة حلوة",
            "en": "Sweet cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.red-cabbage-salad",
          "name": {
            "ar": "لهانة حمراء",
            "en": "Red cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.olives",
          "name": {
            "ar": "زيتون",
            "en": "Olives"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.mz1.vine-leaves",
          "name": {
            "ar": "ورق عنب",
            "en": "Vine leaves"
          },
          "price": 0,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.q2",
      "name": {
        "ar": "اختر نوعين",
        "en": "Choose 2 kinds"
      },
      "type": "quota",
      "required": true,
      "max": 2,
      "enabled": true,
      "options": [
        {
          "key": "opt.q2.hummus",
          "name": {
            "ar": "حمص",
            "en": "Hummus"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.tabbouleh",
          "name": {
            "ar": "تبولة",
            "en": "Tabbouleh"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.fattah",
          "name": {
            "ar": "فتة",
            "en": "Fattah"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.aubergine-dip",
          "name": {
            "ar": "بيتنجانية",
            "en": "Aubergine dip"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.russian-salad",
          "name": {
            "ar": "سلطة روسية",
            "en": "Russian salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.pasta-salad",
          "name": {
            "ar": "معكرونة",
            "en": "Pasta salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.sweet-cabbage-salad",
          "name": {
            "ar": "لهانة حلوة",
            "en": "Sweet cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.red-cabbage-salad",
          "name": {
            "ar": "لهانة حمراء",
            "en": "Red cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.olives",
          "name": {
            "ar": "زيتون",
            "en": "Olives"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q2.vine-leaves",
          "name": {
            "ar": "ورق عنب",
            "en": "Vine leaves"
          },
          "price": 0,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.q4",
      "name": {
        "ar": "اختر 4 أنواع",
        "en": "Choose 4 kinds"
      },
      "type": "quota",
      "required": true,
      "max": 4,
      "enabled": true,
      "options": [
        {
          "key": "opt.q4.hummus",
          "name": {
            "ar": "حمص",
            "en": "Hummus"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.tabbouleh",
          "name": {
            "ar": "تبولة",
            "en": "Tabbouleh"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.fattah",
          "name": {
            "ar": "فتة",
            "en": "Fattah"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.aubergine-dip",
          "name": {
            "ar": "بيتنجانية",
            "en": "Aubergine dip"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.russian-salad",
          "name": {
            "ar": "سلطة روسية",
            "en": "Russian salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.pasta-salad",
          "name": {
            "ar": "معكرونة",
            "en": "Pasta salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.sweet-cabbage-salad",
          "name": {
            "ar": "لهانة حلوة",
            "en": "Sweet cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.red-cabbage-salad",
          "name": {
            "ar": "لهانة حمراء",
            "en": "Red cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.olives",
          "name": {
            "ar": "زيتون",
            "en": "Olives"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q4.vine-leaves",
          "name": {
            "ar": "ورق عنب",
            "en": "Vine leaves"
          },
          "price": 0,
          "enabled": true
        }
      ]
    },
    {
      "key": "group.q5",
      "name": {
        "ar": "اختر 5 أنواع",
        "en": "Choose 5 kinds"
      },
      "type": "quota",
      "required": true,
      "max": 5,
      "enabled": true,
      "options": [
        {
          "key": "opt.q5.hummus",
          "name": {
            "ar": "حمص",
            "en": "Hummus"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.tabbouleh",
          "name": {
            "ar": "تبولة",
            "en": "Tabbouleh"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.fattah",
          "name": {
            "ar": "فتة",
            "en": "Fattah"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.aubergine-dip",
          "name": {
            "ar": "بيتنجانية",
            "en": "Aubergine dip"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.russian-salad",
          "name": {
            "ar": "سلطة روسية",
            "en": "Russian salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.pasta-salad",
          "name": {
            "ar": "معكرونة",
            "en": "Pasta salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.sweet-cabbage-salad",
          "name": {
            "ar": "لهانة حلوة",
            "en": "Sweet cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.red-cabbage-salad",
          "name": {
            "ar": "لهانة حمراء",
            "en": "Red cabbage salad"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.olives",
          "name": {
            "ar": "زيتون",
            "en": "Olives"
          },
          "price": 0,
          "enabled": true
        },
        {
          "key": "opt.q5.vine-leaves",
          "name": {
            "ar": "ورق عنب",
            "en": "Vine leaves"
          },
          "price": 0,
          "enabled": true
        }
      ]
    }
  ],
  "items": [
    {
      "key": "item.rizo-classic",
      "category": "category.rizo-center",
      "name": {
        "ar": "ريزو كلاسيك",
        "en": "Rizo Classic"
      },
      "description": {
        "ar": "رز، قطع ستربس، صلصة باردة",
        "en": "Rice, chicken strips, cool sauce"
      },
      "price": 6000,
      "tag": null,
      "modifierGroups": [
        "group.ssauce"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 1
    },
    {
      "key": "item.rizo-spicy",
      "category": "category.rizo-center",
      "name": {
        "ar": "ريزو سبايسي",
        "en": "Rizo Spicy"
      },
      "description": {
        "ar": "رز، قطع ستربس، صلصة حارة",
        "en": "Rice, chicken strips, hot sauce"
      },
      "price": 6000,
      "tag": null,
      "modifierGroups": [
        "group.ssauce"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 2
    },
    {
      "key": "item.beef-shawarma-rizo",
      "category": "category.rizo-center",
      "name": {
        "ar": "ريزو شاورما لحم",
        "en": "Beef Shawarma Rizo"
      },
      "description": {
        "ar": "رز، شاورما لحم",
        "en": "Rice, beef shawarma"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 3
    },
    {
      "key": "item.chicken-shawarma-rizo",
      "category": "category.rizo-center",
      "name": {
        "ar": "ريزو شاورما دجاج",
        "en": "Chicken Shawarma Rizo"
      },
      "description": {
        "ar": "رز، شاورما دجاج",
        "en": "Rice, chicken shawarma"
      },
      "price": 6000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 4
    },
    {
      "key": "item.fried-chicken-3-pieces",
      "category": "category.fried-chicken-center",
      "name": {
        "ar": "كنتاكي 3 قطع",
        "en": "Fried Chicken · 3 pieces"
      },
      "description": {
        "ar": "3 قطع دجاج مقرمش، بطاطا مقلية، مشروب غازي، ثومية، كولسلو و 3 صمون كنتاكي",
        "en": "3 crispy chicken pieces, fries, a soft drink, garlic sauce, coleslaw and 3 chicken buns"
      },
      "price": 9750,
      "tag": null,
      "modifierGroups": [
        "group.spicy",
        "group.kfc"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 5
    },
    {
      "key": "item.fried-chicken-5-pieces",
      "category": "category.fried-chicken-center",
      "name": {
        "ar": "كنتاكي 5 قطع",
        "en": "Fried Chicken · 5 pieces"
      },
      "description": {
        "ar": "5 قطع دجاج مقرمش، بطاطا مقلية، 2 مشروب غازي، 2 ثومية، كولسلو و 5 صمون كنتاكي",
        "en": "5 crispy chicken pieces, fries, 2 soft drinks, 2 garlic sauces, coleslaw and 5 chicken buns"
      },
      "price": 14750,
      "tag": {
        "ar": "الأكثر طلباً",
        "en": "Most ordered"
      },
      "modifierGroups": [
        "group.spicy",
        "group.kfc"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 6
    },
    {
      "key": "item.fried-chicken-10-pieces",
      "category": "category.fried-chicken-center",
      "name": {
        "ar": "كنتاكي 10 قطع",
        "en": "Fried Chicken · 10 pieces"
      },
      "description": {
        "ar": "10 قطع دجاج مقرمش، بطاطا حجم عائلي، بطل مشروب غازي، 3 ثومية، 2 كولسلو و 10 صمون كنتاكي",
        "en": "10 crispy chicken pieces, family fries, a bottle of soft drink, 3 garlic sauces, 2 coleslaw and 10 chicken buns"
      },
      "price": 27500,
      "tag": null,
      "modifierGroups": [
        "group.spicy",
        "group.kfc"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 7
    },
    {
      "key": "item.strips-4-pieces",
      "category": "category.fried-chicken-center",
      "name": {
        "ar": "ستربس 4 قطع",
        "en": "Strips · 4 pieces"
      },
      "description": {
        "ar": "4 قطع ستربس، بطاطا مقلية، صلصة باردة، نوع مقبلات من اختيارك و 2 صمون فرنسي",
        "en": "4 chicken strips, fries, cool sauce, a mezze of your choice and 2 French buns"
      },
      "price": 8750,
      "tag": null,
      "modifierGroups": [
        "group.mz1",
        "group.kfc"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 8
    },
    {
      "key": "item.strips-6-pieces",
      "category": "category.fried-chicken-center",
      "name": {
        "ar": "ستربس 6 قطع",
        "en": "Strips · 6 pieces"
      },
      "description": {
        "ar": "6 قطع ستربس، بطاطا مقلية، صلصة باردة، نوع مقبلات من اختيارك و 3 صمون فرنسي",
        "en": "6 chicken strips, fries, cool sauce, a mezze of your choice and 3 French buns"
      },
      "price": 10750,
      "tag": null,
      "modifierGroups": [
        "group.mz1",
        "group.kfc"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 9
    },
    {
      "key": "item.bbq-chicken-wings",
      "category": "category.fried-chicken-center",
      "name": {
        "ar": "أجنحة بصلصة الباربيكيو",
        "en": "BBQ Chicken Wings"
      },
      "description": {
        "ar": "10 قطع أجنحة دجاج مشوية بصلصة الباربيكيو، تقدم مع صلصة باربيكيو وبطاطا مقلية",
        "en": "10 grilled chicken wings in BBQ sauce, served with BBQ sauce and fries"
      },
      "price": 7750,
      "tag": null,
      "modifierGroups": [
        "group.bbq"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 10
    },
    {
      "key": "item.twister",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "تويستر",
        "en": "Twister"
      },
      "description": {
        "ar": "خبز صاج، دجاج مقرمش، جبن، خس، طماطم وصلصة",
        "en": "Saj bread, crispy chicken, cheese, lettuce, tomato and sauce"
      },
      "price": 5500,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.sauce",
          "name": {
            "ar": "الصلصة",
            "en": "sauce"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 11
    },
    {
      "key": "item.strips-sandwich",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "ساندويتش ستربس",
        "en": "Strips Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، ستربس، حبش، جبنة، خس، صلصة ستربس وطماطم",
        "en": "French bun, chicken strips, turkey, cheese, lettuce, strips sauce and tomato"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.cheese",
          "name": {
            "ar": "جبن",
            "en": "cheese"
          }
        },
        {
          "key": "ing.lettuce",
          "name": {
            "ar": "خس",
            "en": "lettuce"
          }
        },
        {
          "key": "ing.strips-sauce",
          "name": {
            "ar": "صلصة ستربس",
            "en": "strips sauce"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 12
    },
    {
      "key": "item.zinger-sandwich",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "ساندويتش زنجر",
        "en": "Zinger Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، زنجر، حبش، خس، صلصة زنكر وطماطم",
        "en": "French bun, zinger fillet, turkey, lettuce, zinger sauce and tomato"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.cheese",
          "name": {
            "ar": "جبن",
            "en": "cheese"
          }
        },
        {
          "key": "ing.lettuce",
          "name": {
            "ar": "خس",
            "en": "lettuce"
          }
        },
        {
          "key": "ing.zinger-sauce",
          "name": {
            "ar": "صلصة زنكر",
            "en": "zinger sauce"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 13
    },
    {
      "key": "item.beef-fajita-sandwich",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "ساندويتش فاهيتا لحم",
        "en": "Beef Fajita Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، لحم مشوي، فطر، ذرة، جبنة، فلفل، مايونيز وخس",
        "en": "French bun, grilled beef, mushroom, corn, cheese, pepper, mayonnaise and lettuce"
      },
      "price": 7750,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.lettuce",
          "name": {
            "ar": "خس",
            "en": "lettuce"
          }
        },
        {
          "key": "ing.cheese",
          "name": {
            "ar": "جبن",
            "en": "cheese"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 14
    },
    {
      "key": "item.chicken-fajita-sandwich",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "ساندويتش فاهيتا دجاج",
        "en": "Chicken Fajita Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، دجاج مشوي، ذرة، فطر، جبنة، فلفل، مايونيز وخس",
        "en": "French bun, grilled chicken, corn, mushroom, cheese, pepper, mayonnaise and lettuce"
      },
      "price": 6500,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.lettuce",
          "name": {
            "ar": "خس",
            "en": "lettuce"
          }
        },
        {
          "key": "ing.cheese",
          "name": {
            "ar": "جبن",
            "en": "cheese"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 15
    },
    {
      "key": "item.beef-steak-sandwich",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "ساندويتش ستيك لحم",
        "en": "Beef Steak Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، ستيك لحم، صلصة ستيك، بطاطا مقلية، طماطم وخس",
        "en": "French bun, beef steak, steak sauce, fries, tomato and lettuce"
      },
      "price": 7750,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.fries",
          "name": {
            "ar": "بطاطا مقلية",
            "en": "fries"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.lettuce",
          "name": {
            "ar": "خس",
            "en": "lettuce"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 16
    },
    {
      "key": "item.chicken-steak-sandwich",
      "category": "category.sandwiches-center",
      "name": {
        "ar": "ساندويتش ستيك دجاج",
        "en": "Chicken Steak Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، ستيك دجاج، صلصة ستيك، بطاطا مقلية، طماطم وخس",
        "en": "French bun, chicken steak, steak sauce, fries, tomato and lettuce"
      },
      "price": 6750,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.fries",
          "name": {
            "ar": "بطاطا مقلية",
            "en": "fries"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.lettuce",
          "name": {
            "ar": "خس",
            "en": "lettuce"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 17
    },
    {
      "key": "item.beef-burger",
      "category": "category.burger-center",
      "name": {
        "ar": "بيف بركر",
        "en": "Beef Burger"
      },
      "description": {
        "ar": "صمون فرنسي، شريحة لحم، كاتشب، مايونيز، طماطم وبطاطا مقلية",
        "en": "French bun, beef patty, ketchup, mayonnaise, tomato and fries"
      },
      "price": 6000,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.fries",
          "name": {
            "ar": "بطاطا مقلية",
            "en": "fries"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 18
    },
    {
      "key": "item.double-beef-burger",
      "category": "category.burger-center",
      "name": {
        "ar": "دبل بيف بركر",
        "en": "Double Beef Burger"
      },
      "description": {
        "ar": "صمون فرنسي، 2 شريحة لحم، كاتشب، مايونيز، طماطم وبطاطا مقلية",
        "en": "French bun, 2 beef patties, ketchup, mayonnaise, tomato and fries"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.fries",
          "name": {
            "ar": "بطاطا مقلية",
            "en": "fries"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 19
    },
    {
      "key": "item.spicy-beef-burger",
      "category": "category.burger-center",
      "name": {
        "ar": "بيف بركر سبايسي",
        "en": "Spicy Beef Burger"
      },
      "description": {
        "ar": "صمون فرنسي، شريحة لحم، سبايسي كاتشب، مايونيز، طماطم وهالبينو",
        "en": "French bun, beef patty, spicy ketchup, mayonnaise, tomato and jalapeño"
      },
      "price": 6000,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.jalape-o",
          "name": {
            "ar": "هالبينو",
            "en": "jalapeño"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 20
    },
    {
      "key": "item.mushroom-beef-burger",
      "category": "category.burger-center",
      "name": {
        "ar": "بيف برجر بالفطر",
        "en": "Mushroom Beef Burger"
      },
      "description": {
        "ar": "صمون فرنسي، شريحة لحم، فطر، جبن، كاتشب، مايونيز وطماطم",
        "en": "French bun, beef patty, mushroom, cheese, ketchup, mayonnaise and tomato"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.ketchup",
          "name": {
            "ar": "كاتشب",
            "en": "ketchup"
          }
        },
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 21
    },
    {
      "key": "item.city-burger-meal",
      "category": "category.burger-center",
      "name": {
        "ar": "وجبة بركر ستي",
        "en": "City Burger Meal"
      },
      "description": {
        "ar": "صمون فرنسي، برجر لحم، جبنة، طماطم، بطاطا مقلية، خس، مايونيز وكاتشب. تقدم مع بطاطا مقلية ومشروب غازي",
        "en": "French bun, beef burger, cheese, tomato, fries, lettuce, mayonnaise and ketchup. Served with fries and a soft drink"
      },
      "price": 8250,
      "tag": {
        "ar": "وجبة كاملة",
        "en": "Full meal"
      },
      "modifierGroups": [
        "group.drink",
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.ketchup",
          "name": {
            "ar": "كاتشب",
            "en": "ketchup"
          }
        },
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 22
    },
    {
      "key": "item.beef-shawarma-sandwich",
      "category": "category.shawarma-center",
      "name": {
        "ar": "ساندويتش شاورما لحم",
        "en": "Beef Shawarma Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، شاورما لحم، بطاطا مقلية، طماطم وصوص طرطور",
        "en": "French bun, beef shawarma, fries, tomato and tartar sauce"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.tartar-sauce",
          "name": {
            "ar": "صوص طرطور",
            "en": "tartar sauce"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 23
    },
    {
      "key": "item.chicken-shawarma-sandwich",
      "category": "category.shawarma-center",
      "name": {
        "ar": "ساندويتش شاورما دجاج",
        "en": "Chicken Shawarma Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، شاورما دجاج، بطاطا مقلية، طماطم، مايونيز ومخلل",
        "en": "French bun, chicken shawarma, fries, tomato, mayonnaise and pickles"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        },
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.pickles",
          "name": {
            "ar": "مخلل",
            "en": "pickles"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 24
    },
    {
      "key": "item.beef-arabic-saj",
      "category": "category.shawarma-center",
      "name": {
        "ar": "صاج عربي لحم",
        "en": "Beef Arabic Saj"
      },
      "description": {
        "ar": "خبز صاج، شاورما لحم، ثومية، تقدم مع بطاطا مقلية",
        "en": "Saj bread, beef shawarma, garlic sauce, served with fries"
      },
      "price": 8250,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 25
    },
    {
      "key": "item.chicken-arabic-saj",
      "category": "category.shawarma-center",
      "name": {
        "ar": "صاج عربي دجاج",
        "en": "Chicken Arabic Saj"
      },
      "description": {
        "ar": "خبز صاج، شاورما دجاج، مايونيز، تقدم مع بطاطا مقلية",
        "en": "Saj bread, chicken shawarma, mayonnaise, served with fries"
      },
      "price": 7750,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 26
    },
    {
      "key": "item.beef-shawarma-platter",
      "category": "category.shawarma-center",
      "name": {
        "ar": "طبق شاورما لحم",
        "en": "Beef Shawarma Platter"
      },
      "description": {
        "ar": "300 غرام شاورما لحم، بطاطا مقلية، 3 صمون فرنسي",
        "en": "300 g beef shawarma, fries, 3 French buns"
      },
      "price": 14500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 27
    },
    {
      "key": "item.chicken-shawarma-platter",
      "category": "category.shawarma-center",
      "name": {
        "ar": "طبق شاورما دجاج",
        "en": "Chicken Shawarma Platter"
      },
      "description": {
        "ar": "300 غرام شاورما دجاج، بطاطا مقلية، 3 صمون فرنسي",
        "en": "300 g chicken shawarma, fries, 3 French buns"
      },
      "price": 13250,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 28
    },
    {
      "key": "item.half-kilo-beef-shawarma",
      "category": "category.shawarma-center",
      "name": {
        "ar": "نصف كيلو شاورما لحم",
        "en": "Half Kilo Beef Shawarma"
      },
      "description": {
        "ar": "500 غرام شاورما لحم، بطاطا مقلية، 4 صمون فرنسي",
        "en": "500 g beef shawarma, fries, 4 French buns"
      },
      "price": 20000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 29
    },
    {
      "key": "item.half-kilo-chicken-shawarma",
      "category": "category.shawarma-center",
      "name": {
        "ar": "نصف كيلو شاورما دجاج",
        "en": "Half Kilo Chicken Shawarma"
      },
      "description": {
        "ar": "500 غرام شاورما دجاج، بطاطا مقلية، 4 صمون فرنسي",
        "en": "500 g chicken shawarma, fries, 4 French buns"
      },
      "price": 18000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 30
    },
    {
      "key": "item.one-kilo-beef-shawarma",
      "category": "category.shawarma-center",
      "name": {
        "ar": "كيلو شاورما لحم",
        "en": "One Kilo Beef Shawarma"
      },
      "description": {
        "ar": "1 كيلو شاورما لحم، بطاطا مقلية، 8 صمون فرنسي",
        "en": "1 kg beef shawarma, fries, 8 French buns"
      },
      "price": 37500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 31
    },
    {
      "key": "item.one-kilo-chicken-shawarma",
      "category": "category.shawarma-center",
      "name": {
        "ar": "كيلو شاورما دجاج",
        "en": "One Kilo Chicken Shawarma"
      },
      "description": {
        "ar": "1 كيلو شاورما دجاج، بطاطا مقلية، 8 صمون فرنسي",
        "en": "1 kg chicken shawarma, fries, 8 French buns"
      },
      "price": 33000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 32
    },
    {
      "key": "item.chicken-escalope-sandwich",
      "category": "category.escalope-center",
      "name": {
        "ar": "ساندويتش سكالوب دجاج",
        "en": "Chicken Escalope Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، قطع إسكالوب دجاج، طماطم، بطاطا مقلية، كاتشب ومايونيز",
        "en": "French bun, chicken escalope, tomato, fries, ketchup and mayonnaise"
      },
      "price": 6750,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.fries",
          "name": {
            "ar": "بطاطا مقلية",
            "en": "fries"
          }
        },
        {
          "key": "ing.ketchup",
          "name": {
            "ar": "كاتشب",
            "en": "ketchup"
          }
        },
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 33
    },
    {
      "key": "item.beef-escalope-sandwich",
      "category": "category.escalope-center",
      "name": {
        "ar": "ساندويتش سكالوب لحم",
        "en": "Beef Escalope Sandwich"
      },
      "description": {
        "ar": "صمون فرنسي، قطع إسكالوب لحم، طماطم، بطاطا مقلية وصاص",
        "en": "French bun, beef escalope, tomato, fries and sauce"
      },
      "price": 8750,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.fries",
          "name": {
            "ar": "بطاطا مقلية",
            "en": "fries"
          }
        },
        {
          "key": "ing.ketchup",
          "name": {
            "ar": "كاتشب",
            "en": "ketchup"
          }
        },
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 34
    },
    {
      "key": "item.escalope-meal-5-pieces",
      "category": "category.escalope-center",
      "name": {
        "ar": "وجبة سكالوب 5 قطع",
        "en": "Escalope Meal · 5 pieces"
      },
      "description": {
        "ar": "5 قطع سكالوب دجاج، نوع مقبلات، بطاطا مقلية وصمون فرنسي",
        "en": "5 chicken escalope pieces, a mezze, fries and French bun"
      },
      "price": 14000,
      "tag": null,
      "modifierGroups": [
        "group.mz1"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 35
    },
    {
      "key": "item.escalope-meal-10-pieces",
      "category": "category.escalope-center",
      "name": {
        "ar": "وجبة سكالوب 10 قطع",
        "en": "Escalope Meal · 10 pieces"
      },
      "description": {
        "ar": "10 قطع سكالوب دجاج، مقبلات وسط، بطاطا مقلية، 4 مشروب غازي وصمون فرنسي",
        "en": "10 chicken escalope pieces, medium mezze, fries, 4 soft drinks and French bun"
      },
      "price": 26500,
      "tag": null,
      "modifierGroups": [
        "group.q4"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 36
    },
    {
      "key": "item.mixed-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا كت (مشكل) وسط",
        "en": "Mixed Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، لحم مفروم، دجاج مفروم، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, minced beef, minced chicken, olives, tomato slices and pepper"
      },
      "price": 12000,
      "tag": null,
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 37
    },
    {
      "key": "item.mixed-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا كت (مشكل) كبير",
        "en": "Mixed Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، لحم مفروم، دجاج مفروم، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, minced beef, minced chicken, olives, tomato slices and pepper"
      },
      "price": 16500,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 38
    },
    {
      "key": "item.vegetable-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا خضراوات وسط",
        "en": "Vegetable Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, olives, tomato slices and pepper"
      },
      "price": 10000,
      "tag": null,
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 39
    },
    {
      "key": "item.vegetable-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا خضراوات كبير",
        "en": "Vegetable Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, olives, tomato slices and pepper"
      },
      "price": 14500,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 40
    },
    {
      "key": "item.margherita-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا ماركريتا (جبن) وسط",
        "en": "Margherita Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، جبنة موزاريلا",
        "en": "Dough, pizza sauce, mozzarella cheese"
      },
      "price": 10000,
      "tag": null,
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 41
    },
    {
      "key": "item.margherita-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا ماركريتا (جبن) كبير",
        "en": "Margherita Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، جبنة موزاريلا",
        "en": "Dough, pizza sauce, mozzarella cheese"
      },
      "price": 14500,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 42
    },
    {
      "key": "item.pepperoni-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا بيبروني وسط",
        "en": "Pepperoni Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شرائح بيبروني",
        "en": "Dough, pizza sauce, mozzarella, pepperoni slices"
      },
      "price": 14500,
      "tag": {
        "ar": "الأكثر طلباً",
        "en": "Most ordered"
      },
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 43
    },
    {
      "key": "item.pepperoni-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا بيبروني كبير",
        "en": "Pepperoni Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شرائح بيبروني",
        "en": "Dough, pizza sauce, mozzarella, pepperoni slices"
      },
      "price": 17750,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 44
    },
    {
      "key": "item.beef-shawarma-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا شاورما لحم وسط",
        "en": "Beef Shawarma Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شاورما لحم، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, beef shawarma, olives, tomato slices and pepper"
      },
      "price": 17750,
      "tag": null,
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [
        {
          "key": "ing.tomato-slices",
          "name": {
            "ar": "شرائح طماطم",
            "en": "tomato slices"
          }
        },
        {
          "key": "ing.green-pepper",
          "name": {
            "ar": "فلفل أخضر",
            "en": "green pepper"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 45
    },
    {
      "key": "item.beef-shawarma-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا شاورما لحم كبير",
        "en": "Beef Shawarma Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شاورما لحم، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, beef shawarma, olives, tomato slices and pepper"
      },
      "price": 20750,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [
        {
          "key": "ing.tomato-slices",
          "name": {
            "ar": "شرائح طماطم",
            "en": "tomato slices"
          }
        },
        {
          "key": "ing.green-pepper",
          "name": {
            "ar": "فلفل أخضر",
            "en": "green pepper"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 46
    },
    {
      "key": "item.chicken-shawarma-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا شاورما دجاج وسط",
        "en": "Chicken Shawarma Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شاورما دجاج، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, chicken shawarma, olives, tomato slices and pepper"
      },
      "price": 17750,
      "tag": null,
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [
        {
          "key": "ing.tomato-slices",
          "name": {
            "ar": "شرائح طماطم",
            "en": "tomato slices"
          }
        },
        {
          "key": "ing.green-pepper",
          "name": {
            "ar": "فلفل أخضر",
            "en": "green pepper"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 47
    },
    {
      "key": "item.chicken-shawarma-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا شاورما دجاج كبير",
        "en": "Chicken Shawarma Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شاورما دجاج، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, chicken shawarma, olives, tomato slices and pepper"
      },
      "price": 20750,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [
        {
          "key": "ing.tomato-slices",
          "name": {
            "ar": "شرائح طماطم",
            "en": "tomato slices"
          }
        },
        {
          "key": "ing.green-pepper",
          "name": {
            "ar": "فلفل أخضر",
            "en": "green pepper"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 48
    },
    {
      "key": "item.mixed-shawarma-pizza-medium",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا شاورما مكس وسط",
        "en": "Mixed Shawarma Pizza · Medium"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شاورما دجاج ولحم، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, chicken and beef shawarma, olives, tomato slices and pepper"
      },
      "price": 17750,
      "tag": null,
      "modifierGroups": [
        "group.chzm"
      ],
      "removable": [
        {
          "key": "ing.tomato-slices",
          "name": {
            "ar": "شرائح طماطم",
            "en": "tomato slices"
          }
        },
        {
          "key": "ing.green-pepper",
          "name": {
            "ar": "فلفل أخضر",
            "en": "green pepper"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 49
    },
    {
      "key": "item.mixed-shawarma-pizza-large",
      "category": "category.italian-center",
      "name": {
        "ar": "بيتزا شاورما مكس كبير",
        "en": "Mixed Shawarma Pizza · Large"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، شاورما دجاج ولحم، زيتون، شرائح طماطم وفلفل",
        "en": "Dough, pizza sauce, mozzarella, chicken and beef shawarma, olives, tomato slices and pepper"
      },
      "price": 20750,
      "tag": null,
      "modifierGroups": [
        "group.chzl"
      ],
      "removable": [
        {
          "key": "ing.tomato-slices",
          "name": {
            "ar": "شرائح طماطم",
            "en": "tomato slices"
          }
        },
        {
          "key": "ing.green-pepper",
          "name": {
            "ar": "فلفل أخضر",
            "en": "green pepper"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 50
    },
    {
      "key": "item.italian-saj-chicken",
      "category": "category.italian-center",
      "name": {
        "ar": "صاج إيطالي دجاج",
        "en": "Italian Saj · Chicken"
      },
      "description": {
        "ar": "عجينة محشوة شاورما دجاج، بطاطا مقلية وجبن",
        "en": "Dough filled with chicken shawarma, fries and cheese"
      },
      "price": 8750,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 51
    },
    {
      "key": "item.italian-saj-beef",
      "category": "category.italian-center",
      "name": {
        "ar": "صاج إيطالي لحم",
        "en": "Italian Saj · Beef"
      },
      "description": {
        "ar": "عجينة محشوة شاورما لحم، بطاطا مقلية وجبن",
        "en": "Dough filled with beef shawarma, fries and cheese"
      },
      "price": 8750,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 52
    },
    {
      "key": "item.beef-lasagne",
      "category": "category.italian-center",
      "name": {
        "ar": "لازانيا باللحم",
        "en": "Beef Lasagne"
      },
      "description": {
        "ar": "شرائح لازانيا، لحم، جبنة وصوص بشاميل",
        "en": "Lasagne sheets, beef, cheese and béchamel sauce"
      },
      "price": 11000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 53
    },
    {
      "key": "item.garlic-bread",
      "category": "category.italian-center",
      "name": {
        "ar": "خبز بالثوم",
        "en": "Garlic Bread"
      },
      "description": {
        "ar": "عجينة، صوص بيتزا، موزاريلا، اوريكانو وثوم",
        "en": "Dough, pizza sauce, mozzarella, oregano and garlic"
      },
      "price": 5000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 54
    },
    {
      "key": "item.hot-dog",
      "category": "category.hot-dog-center",
      "name": {
        "ar": "هوت دوغ",
        "en": "Hot Dog"
      },
      "description": {
        "ar": "صمون فرنسي، هوت دوج، بطاطا مقلية، كاتشب ومايونيز",
        "en": "French bun, hot dog, fries, ketchup and mayonnaise"
      },
      "price": 4500,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.ketchup",
          "name": {
            "ar": "كاتشب",
            "en": "ketchup"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 55
    },
    {
      "key": "item.cheese-hot-dog",
      "category": "category.hot-dog-center",
      "name": {
        "ar": "هوت دوغ بالجبن",
        "en": "Cheese Hot Dog"
      },
      "description": {
        "ar": "صمون فرنسي، هوت دوج، جبن، بطاطا مقلية، كاتشب ومايونيز",
        "en": "French bun, hot dog, cheese, fries, ketchup and mayonnaise"
      },
      "price": 5000,
      "tag": null,
      "modifierGroups": [
        "group.egg"
      ],
      "removable": [
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.cheese",
          "name": {
            "ar": "جبن",
            "en": "cheese"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 56
    },
    {
      "key": "item.egg-hot-dog",
      "category": "category.hot-dog-center",
      "name": {
        "ar": "هوت دوغ بالبيض",
        "en": "Egg Hot Dog"
      },
      "description": {
        "ar": "صمون فرنسي، هوت دوج، بيض، بطاطا مقلية، كاتشب ومايونيز",
        "en": "French bun, hot dog, egg, fries, ketchup and mayonnaise"
      },
      "price": 5000,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.egg",
          "name": {
            "ar": "بيض",
            "en": "egg"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 57
    },
    {
      "key": "item.city-center-platter",
      "category": "category.platters-center",
      "name": {
        "ar": "طبق ستي سنتر",
        "en": "City Center Platter"
      },
      "description": {
        "ar": "2 كنتاكي، 2 ستربس، 2 زنكر، 2 سكالوب دجاج، شاورما لحم ودجاج، ريزو، مقبلات وسط، بطاطا، ثومية، كول سلو، صلصة باردة وسبايسي وبطل بيبسي",
        "en": "2 fried chicken, 2 strips, 2 zinger, 2 chicken escalope, beef and chicken shawarma, rizo, medium mezze, fries, garlic sauce, coleslaw, cool and spicy sauce and a bottle of Pepsi"
      },
      "price": 27500,
      "tag": {
        "ar": "عرض الأسبوع",
        "en": "Deal of the week"
      },
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 58
    },
    {
      "key": "item.healthy-meal",
      "category": "category.platters-center",
      "name": {
        "ar": "وجبة صحية",
        "en": "Healthy Meal"
      },
      "description": {
        "ar": "2 قطع ستيك دجاج، رز أبيض، صلصة باربيكيو وخضار سوتيه",
        "en": "2 chicken steak pieces, white rice, BBQ sauce and sautéed vegetables"
      },
      "price": 5000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 59
    },
    {
      "key": "item.mezze-small",
      "category": "category.mezze-center",
      "name": {
        "ar": "مقبلات صغير",
        "en": "Mezze · Small"
      },
      "description": {
        "ar": "نوعان مقبلات مشكلة فريش، عدد 2 لكل خانة",
        "en": "2 kinds of fresh mixed mezze, 2 portions each"
      },
      "price": 3000,
      "tag": null,
      "modifierGroups": [
        "group.q2"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 60
    },
    {
      "key": "item.mezze-medium",
      "category": "category.mezze-center",
      "name": {
        "ar": "مقبلات وسط",
        "en": "Mezze · Medium"
      },
      "description": {
        "ar": "4 أنواع مقبلات مشكلة فريش، عدد 2 لكل خانة",
        "en": "4 kinds of fresh mixed mezze, 2 portions each"
      },
      "price": 5000,
      "tag": null,
      "modifierGroups": [
        "group.q4"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 61
    },
    {
      "key": "item.mezze-large",
      "category": "category.mezze-center",
      "name": {
        "ar": "مقبلات كبير",
        "en": "Mezze · Large"
      },
      "description": {
        "ar": "5 أنواع مقبلات مشكلة فريش، عدد 2 لكل خانة",
        "en": "5 kinds of fresh mixed mezze, 2 portions each"
      },
      "price": 7000,
      "tag": null,
      "modifierGroups": [
        "group.q5"
      ],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 62
    },
    {
      "key": "item.kids-beef-burger-meal",
      "category": "category.kids-center",
      "name": {
        "ar": "وجبة بيف بركر أطفال",
        "en": "Kids Beef Burger Meal"
      },
      "description": {
        "ar": "ساندويتش بيف بركر، كاتشب ومايونيز. تقدم مع بطاطا مقلية، عصير ولعبة",
        "en": "Beef burger sandwich, ketchup and mayonnaise. Served with fries, a juice and a toy"
      },
      "price": 7250,
      "tag": null,
      "modifierGroups": [],
      "removable": [
        {
          "key": "ing.ketchup",
          "name": {
            "ar": "كاتشب",
            "en": "ketchup"
          }
        },
        {
          "key": "ing.mayonnaise",
          "name": {
            "ar": "مايونيز",
            "en": "mayonnaise"
          }
        },
        {
          "key": "ing.tomato",
          "name": {
            "ar": "طماطم",
            "en": "tomato"
          }
        }
      ],
      "image": "item.photo",
      "enabled": true,
      "order": 63
    },
    {
      "key": "item.kids-fried-chicken-meal",
      "category": "category.kids-center",
      "name": {
        "ar": "وجبة كنتاكي أطفال",
        "en": "Kids Fried Chicken Meal"
      },
      "description": {
        "ar": "2 قطع كنتاكي. تقدم مع بطاطا مقلية، عصير، 2 صمون كنتاكي ولعبة",
        "en": "2 fried chicken pieces. Served with fries, a juice, 2 chicken buns and a toy"
      },
      "price": 7250,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 64
    },
    {
      "key": "item.kids-strips-meal",
      "category": "category.kids-center",
      "name": {
        "ar": "وجبة ستربس أطفال",
        "en": "Kids Strips Meal"
      },
      "description": {
        "ar": "2 قطع ستربس. تقدم مع بطاطا مقلية، عصير، 2 صمون كنتاكي ولعبة",
        "en": "2 chicken strips. Served with fries, a juice, 2 chicken buns and a toy"
      },
      "price": 7250,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 65
    },
    {
      "key": "item.fries-small",
      "category": "category.sides-center",
      "name": {
        "ar": "بطاطا صغير",
        "en": "Fries · Small"
      },
      "description": {
        "ar": "أصابع البطاطا المقلية، الحجم الصغير",
        "en": "Fried potato fingers, small size"
      },
      "price": 2000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 66
    },
    {
      "key": "item.fries-large",
      "category": "category.sides-center",
      "name": {
        "ar": "بطاطا كبير",
        "en": "Fries · Large"
      },
      "description": {
        "ar": "أصابع البطاطا المقلية، الحجم الكبير",
        "en": "Fried potato fingers, large size"
      },
      "price": 2500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 67
    },
    {
      "key": "item.cheese-fries",
      "category": "category.sides-center",
      "name": {
        "ar": "بطاطا بالجبن",
        "en": "Cheese Fries"
      },
      "description": {
        "ar": "أصابع البطاطا المقلية بالجبنة",
        "en": "Fried potato fingers with cheese"
      },
      "price": 3000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 68
    },
    {
      "key": "item.caesar-salad",
      "category": "category.sides-center",
      "name": {
        "ar": "سلطة سيزر",
        "en": "Caesar Salad"
      },
      "description": {
        "ar": "قطع دجاج، خس، جبنة بارميزان، خبز مقرمش وصلصة سيزر",
        "en": "Chicken pieces, lettuce, parmesan, croutons and Caesar dressing"
      },
      "price": 4500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 69
    },
    {
      "key": "item.2-french-buns",
      "category": "category.sides-center",
      "name": {
        "ar": "2 صمون فرنسي",
        "en": "2 French Buns"
      },
      "description": {
        "ar": "2 قطع صمون فرنسي إضافي",
        "en": "2 extra French buns"
      },
      "price": 500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 70
    },
    {
      "key": "item.5-chicken-buns",
      "category": "category.sides-center",
      "name": {
        "ar": "5 صمون كنتاكي",
        "en": "5 Chicken Buns"
      },
      "description": {
        "ar": "5 قطع صمون كنتاكي إضافي",
        "en": "5 extra chicken buns"
      },
      "price": 500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 71
    },
    {
      "key": "item.pepsi",
      "category": "category.cold-drinks-center",
      "name": {
        "ar": "بيبسي",
        "en": "Pepsi"
      },
      "description": {
        "ar": "مشروب غازي",
        "en": "Soft drink"
      },
      "price": 1000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 72
    },
    {
      "key": "item.diet-pepsi",
      "category": "category.cold-drinks-center",
      "name": {
        "ar": "بيبسي دايت",
        "en": "Diet Pepsi"
      },
      "description": {
        "ar": "مشروب غازي",
        "en": "Soft drink"
      },
      "price": 1000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 73
    },
    {
      "key": "item.7up",
      "category": "category.cold-drinks-center",
      "name": {
        "ar": "سفن اب",
        "en": "7UP"
      },
      "description": {
        "ar": "مشروب غازي",
        "en": "Soft drink"
      },
      "price": 1000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 74
    },
    {
      "key": "item.mirinda",
      "category": "category.cold-drinks-center",
      "name": {
        "ar": "ميرندا",
        "en": "Mirinda"
      },
      "description": {
        "ar": "مشروب غازي",
        "en": "Soft drink"
      },
      "price": 1000,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 75
    },
    {
      "key": "item.water",
      "category": "category.cold-drinks-center",
      "name": {
        "ar": "ماء",
        "en": "Water"
      },
      "description": {
        "ar": "مياه معدنية",
        "en": "Bottled water"
      },
      "price": 500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 76
    },
    {
      "key": "item.kids-juice",
      "category": "category.cold-drinks-center",
      "name": {
        "ar": "عصير أطفال",
        "en": "Kids Juice"
      },
      "description": {
        "ar": "عصير يومي برتقال",
        "en": "Daily orange juice"
      },
      "price": 500,
      "tag": null,
      "modifierGroups": [],
      "removable": [],
      "image": "item.photo",
      "enabled": true,
      "order": 77
    }
  ],
  "addressLabels": [
    {
      "key": "label.home",
      "name": {
        "ar": "البيت",
        "en": "Home"
      }
    },
    {
      "key": "label.work",
      "name": {
        "ar": "العمل",
        "en": "Work"
      }
    },
    {
      "key": "label.other",
      "name": {
        "ar": "عنوان آخر",
        "en": "Other"
      }
    }
  ],
  "upsellTabs": [
    {
      "key": "upsell.sides",
      "name": {
        "ar": "الجانبين",
        "en": "Sides"
      },
      "category": "category.sides-center"
    },
    {
      "key": "upsell.drinks",
      "name": {
        "ar": "المشروبات",
        "en": "Drinks"
      },
      "category": "category.cold-drinks-center"
    }
  ]
} as unknown as CCConfig;

export default defaultConfig;
