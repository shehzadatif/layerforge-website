import {
  drawingPrintingHref,
  drawingPrintingPrices,
  drawingPrintingTurnaround,
} from "./drawingPrinting";
import { aFramePrintingPrices, matteEventFoamBoardPrices, matteEventPosterPrices, posterPrintingPrices } from "./posterPrinting";

type PriceListRow = readonly [
  item: string,
  price: string,
  aliases?: readonly string[],
  quantityPricing?: {
    label: string;
    tiers: readonly (readonly [quantity: number, price: number])[];
  },
];

interface PriceListSection {
  id: string;
  title: string;
  rows: readonly PriceListRow[];
  note?: string;
  href?: string;
}

function quantityPriceRow(
  label: string,
  aliases: readonly string[],
  tiers: NonNullable<PriceListRow[3]>["tiers"],
): PriceListRow {
  return [
    `${label}, ${tiers.map(([quantity]) => quantity).join(" / ")} copies`,
    tiers.map(([, price]) => `$${price}`).join(" / "),
    aliases,
    { label, tiers },
  ];
}

export const priceListSections: PriceListSection[] = [
  {
    id: "apparel",
    title: "Apparel printing",
    rows: [
      [
        "T-shirt, front print",
        "$20 each",
        [
          "t shirt",
          "t shirts",
          "tshirt",
          "tshirts",
          "tee",
          "tees",
          "shirt",
          "shirts",
          "front only t shirt",
          "front print t shirt",
          "t shirt front only",
        ],
      ],
      [
        "T-shirt, front and back print",
        "$25 each",
        [
          "t shirt",
          "t shirts",
          "tshirt",
          "tshirts",
          "tee",
          "tees",
          "shirt",
          "shirts",
          "front and back t shirt",
          "t shirt front and back",
          "shirt front and back",
          "double sided t shirt",
        ],
      ],
      [
        "Business or team T-shirts",
        "$18 each",
        [
          "team t shirt",
          "team t shirts",
          "team shirts",
          "business t shirts",
          "business shirts",
          "staff shirts",
        ],
      ],
      [
        "Sweatshirt, front print",
        "$32 each",
        [
          "sweatshirt",
          "sweatshirts",
          "crewneck",
          "crewnecks",
          "front only sweatshirt",
        ],
      ],
      [
        "Sweatshirt, front and back print",
        "$35 each",
        [
          "sweatshirt",
          "sweatshirts",
          "crewneck",
          "crewnecks",
          "sweatshirt front and back",
        ],
      ],
      [
        "Hoodie, front print",
        "$36 each",
        ["hoodie", "hoodies", "front only hoodie", "hoodie front only"],
      ],
      [
        "Hoodie, front and back print",
        "$40 each",
        [
          "hoodie",
          "hoodies",
          "hoodie front and back",
          "front and back hoodie",
          "double sided hoodie",
        ],
      ],
      [
        "Cap or hat, front logo",
        "$18 each",
        ["cap", "caps", "hat", "hats", "baseball cap"],
      ],
      [
        "Polos, hi-vis safety wear, aprons and tote bags",
        "Quote per order",
        [
          "polo",
          "polos",
          "polo shirt",
          "polo shirts",
          "hi vis",
          "safety wear",
          "apron",
          "aprons",
          "tote bag",
          "tote bags",
        ],
      ],
    ],
    note: "No minimum on most apparel. Quantity discounts are available. We can inspect garments you bring in before printing. T-shirts are 153+ GSM (4.5 oz+); sweatshirts and hoodies are 271+ GSM (8 oz+).",
  },
  {
    id: "drinkware",
    title: "Mugs, tumblers and drinkware",
    rows: [
      [
        "Custom printed mug, photo or logo",
        "$10 each",
        [
          "mug",
          "mugs",
          "coffee mug",
          "coffee mugs",
          "ceramic mug",
          "ceramic mugs",
          "printed mug",
          "printed mugs",
        ],
      ],
      [
        "Custom printed mugs, 50 or more",
        "$8 each",
        [
          "mug",
          "mugs",
          "coffee mug",
          "coffee mugs",
          "ceramic mug",
          "ceramic mugs",
          "printed mug",
          "printed mugs",
        ],
      ],
      [
        "Custom tumbler, full-colour print",
        "From $10",
        ["tumbler", "tumblers", "printed tumbler", "printed tumblers"],
      ],
      [
        "Travel mug",
        "Quote based on quantity and design",
        ["travel mug", "travel mugs", "travel cup", "travel cups"],
      ],
      [
        "Laser engraving on your Yeti or tumbler",
        "$15 per item",
        [
          "tumbler",
          "tumblers",
          "yeti",
          "engraved tumbler",
          "engraved tumblers",
          "laser engraving on a tumbler",
          "yeti engraving",
        ],
      ],
      [
        "Hip flask with custom laser engraving",
        "From $20",
        ["hip flask", "hip flasks"],
      ],
    ],
  },
  {
    id: "canvas",
    title: "Canvas prints",
    rows: [
      [
        "8 × 10 in",
        "$24.99",
        [
          "canvas",
          "canvas print",
          "canvas prints",
          "8 x 10 canvas",
          "8x10 canvas",
          "canvas 8 x 10",
          "canvas print 8 x 10",
          "8x10 canvas print",
          "8 x 10 canvas print",
        ],
      ],
      [
        "10 × 12 in",
        "$29.99",
        [
          "canvas",
          "canvas print",
          "canvas prints",
          "10 x 12 canvas",
          "10x12 canvas",
          "canvas 10 x 12",
          "canvas print 10 x 12",
          "10x12 canvas print",
          "10 x 12 canvas print",
        ],
      ],
      [
        "11 × 14 in",
        "$34.99",
        [
          "canvas",
          "canvas print",
          "canvas prints",
          "11 x 14 canvas",
          "11x14 canvas",
          "canvas 11 x 14",
          "canvas print 11 x 14",
          "11x14 canvas print",
          "11 x 14 canvas print",
        ],
      ],
      [
        "12 × 16 in",
        "$39.99",
        [
          "canvas",
          "canvas print",
          "canvas prints",
          "12 x 16 canvas",
          "12x16 canvas",
          "canvas 12 x 16",
          "canvas print 12 x 16",
          "12x16 canvas print",
          "12 x 16 canvas print",
        ],
      ],
      [
        "A3",
        "$40",
        ["canvas", "canvas print", "canvas prints", "a3 canvas", "canvas a3"],
      ],
      ["Background removal or significant editing", "+$10"],
      ["Custom artwork or design", "+$15 to $30"],
    ],
    note: "Basic photo adjustment is included. Maximum canvas size is A3.",
  },
  {
    id: "decals",
    title: "Stickers, decals and labels",
    rows: [
      [
        "Small stickers or labels",
        "From $1.25 each",
        [
          "sticker",
          "stickers",
          "label",
          "labels",
          "small sticker",
          "small stickers",
          "small labels",
        ],
      ],
      [
        "Small custom decals",
        "From $5",
        [
          "decal",
          "decals",
          "small decal",
          "small decals",
          "small custom decal",
          "small custom decals",
        ],
      ],
      [
        "Medium decals",
        "From $10",
        ["decal", "decals", "medium decal", "medium decals"],
      ],
      ["A4 sheet", "From $20", ["a4 sticker sheet", "a4 decal sheet"]],
      ["A3 sheet", "From $35", ["a3 sticker sheet", "a3 decal sheet"]],
      [
        "UV-DTF decals, 75 decals with one design",
        "$65",
        ["uv dtf decal", "uv dtf decals", "75 decals"],
      ],
      [
        "UV-DTF image correction or background removal",
        "+$15",
        ["uv dtf image correction", "uv dtf background removal"],
      ],
      ["UV-DTF extra artwork", "+$10 each", ["uv dtf extra artwork"]],
      [
        "Rush service for decals",
        "+25%",
        ["decal rush service", "rush decals"],
      ],
    ],
    note: "Sheet sizes up to A3. Final price depends on size, material, quantity and artwork.",
  },
  {
    id: "engraving",
    title: "Laser engraving and personalized gifts",
    rows: [
      [
        "Keychain, single-sided text",
        "$5 each",
        ["keychain", "keychains", "single sided keychain"],
      ],
      [
        "Personalized keychain, keychain included",
        "$10 each",
        ["keychain", "keychains", "personalized keychain"],
      ],
      ["Pet tag", "$10 each", ["pet tag", "pet tags", "dog tag", "dog tags"]],
      [
        "Personalized bamboo pen",
        "From $3 each",
        ["bamboo pen", "bamboo pens", "personalized pen", "personalized pens"],
      ],
      [
        "Wallet engraving, initials",
        "$10 to $15",
        ["wallet engraving", "engrave a wallet"],
      ],
      [
        "Leather engraving, pouches, cases, belts and accessories",
        "From $15",
        [
          "leather engraving",
          "engrave leather",
          "engraved leather",
          "leather pouch",
          "leather pouches",
          "leather belt",
          "leather belts",
          "leather accessories",
        ],
      ],
      [
        "Silver plate engraving",
        "$15 to $20",
        ["silver plate engraving", "engrave silver plate"],
      ],
      [
        "Metal business cards, 300, one side, blanks included",
        "$2 per card",
        ["metal business card", "metal business cards"],
      ],
      [
        "Metal business cards, 300, both sides, blanks included",
        "$3 per card",
        ["metal business card", "metal business cards"],
      ],
      [
        "Metal business cards, one side, you supply the blanks",
        "$1 per card",
        ["metal business card", "metal business cards"],
      ],
      [
        "Metal business cards, both sides, you supply the blanks",
        "$2 per card",
        ["metal business card", "metal business cards"],
      ],
      [
        "Other engraving, including wood, leather, acrylic, slate, cutting boards, coasters, knives and awards",
        "Quote per order",
        ["engraving", "laser engraving"],
      ],
    ],
  },
  {
    id: "custom-products",
    title: "More custom products",
    rows: [
      [
        "Custom mouse pad, A4 or US Letter (8.5 × 11 in for Letter)",
        "$10 each",
        ["mouse pad", "mouse pads", "mousepad", "mousepads"],
      ],
      [
        "Custom mouse pads, 100 or more",
        "$7 each",
        ["mouse pad", "mouse pads", "mousepad", "mousepads"],
      ],
      [
        "Glossy acrylic fridge magnets, minimum 5",
        "$6 each",
        [
          "fridge magnet",
          "fridge magnets",
          "acrylic fridge magnet",
          "acrylic fridge magnets",
        ],
      ],
      [
        "Acrylic fridge magnets, set of 10",
        "$54 per set",
        [
          "fridge magnet",
          "fridge magnets",
          "acrylic fridge magnet",
          "acrylic fridge magnets",
        ],
      ],
      [
        "Acrylic fridge magnet, single",
        "$12 each",
        [
          "fridge magnet",
          "fridge magnets",
          "acrylic fridge magnet",
          "acrylic fridge magnets",
        ],
      ],
      [
        "Flat vinyl fridge magnets, minimum 5",
        "$5 each",
        [
          "fridge magnet",
          "fridge magnets",
          "vinyl fridge magnet",
          "vinyl fridge magnets",
        ],
      ],
      [
        "Vinyl fridge magnets, set of 10",
        "$45 per set",
        [
          "fridge magnet",
          "fridge magnets",
          "vinyl fridge magnet",
          "vinyl fridge magnets",
        ],
      ],
      [
        "Vinyl fridge magnet, single",
        "$10 each",
        [
          "fridge magnet",
          "fridge magnets",
          "vinyl fridge magnet",
          "vinyl fridge magnets",
        ],
      ],
      ["Custom phone case", "From $15", ["phone case", "phone cases"]],
      [
        "Signs and business displays",
        "From $10",
        ["sign", "signs", "business display", "business displays"],
      ],
      ["Box printing", "$5 to $10 per box", ["box printing", "print on boxes"]],
      ["Artwork creation", "$25", ["artwork creation", "create artwork"]],
      [
        "DTF transfers and personalized products for businesses, events and gifts",
        "Quote per order",
        ["dtf transfer", "dtf transfers"],
      ],
    ],
  },
  {
    id: "3d-printing",
    title: "3D printing and tool holders",
    rows: [
      [
        "3D printing, PLA, PETG, ABS or ASA, up to 256 × 256 × 256 mm",
        "From $15 per job",
        ["3d printing", "3d print", "3d prints"],
      ],
      [
        "Tool and battery holders for DeWalt, Milwaukee, Makita, Bosch and Ridgid",
        "From $5 to $6 each",
        ["tool holder", "tool holders", "battery holder", "battery holders"],
      ],
      [
        "Battery caddies and multi-slot holders",
        "$12 to $30",
        ["battery caddy", "battery caddies", "multi slot holder"],
      ],
      [
        "DeWalt table saw hose adapter, straight or elbow",
        "$10 straight / $20 elbow",
        ["table saw hose adapter", "table saw hose adapters"],
      ],
      [
        "EV charger and cable holder",
        "$20 to $35 by model",
        ["ev charger holder", "ev cable holder", "ev charger and cable holder"],
      ],
      [
        "Orbital sander holder and other workshop holders",
        "From $15",
        [
          "orbital sander holder",
          "orbital sander holders",
          "workshop holder",
          "workshop holders",
        ],
      ],
    ],
    note: "See the Shop for prices by model. Bulk discounts vary by item. Selected DeWalt holders are 10% off when you order 10 or more. Send your file or item details for an exact quote.",
  },
  {
    id: "drawing-printing",
    title: "Architectural drawing printing",
    rows: drawingPrintingPrices,
    note: `Send a PDF of your blueprints, site plans or CAD drawings. We print on 20 lb bond paper. ${drawingPrintingTurnaround}`,
    href: drawingPrintingHref,
  },
  {
    id: "poster-sign-printing",
    title: "Poster & sign printing",
    rows: [
      ...posterPrintingPrices,
      ...Object.values(aFramePrintingPrices),
      [
        "Shop signs, menu boards, photo posters and event signs on poster paper",
        "Same poster prices by finish and size",
        [
          "shop sign",
          "shop signs",
          "menu board",
          "menu boards",
          "photo poster",
          "photo posters",
        ],
      ],
      [
        "Custom poster or sign sizes up to 24 in wide",
        "Quote per order",
        [
          "custom poster size",
          "custom poster sizes",
          "custom sign size",
          "custom sign sizes",
        ],
      ],
    ],
    note: "Matte is glare-free, satin gives the best photo quality, and adhesive peel & stick applies directly to smooth surfaces. Ask about bulk pricing for five or more posters. Turnaround is 1–3 business days depending on quantity.",
  },
  {
    id: "wedding-signs",
    title: "Wedding & event signs",
    rows: [
      ...matteEventFoamBoardPrices.map(({ width, height, price }): PriceListRow => [
        `Wedding or event sign, ${width} × ${height} in, matte on foam board`,
        price,
        [
          ...eventSignAliases(width, height, "foam board sign"),
          ...printSizeAliases("mounted wedding sign", width, height),
          ...printSizeAliases("mounted event sign", width, height),
        ],
      ]),
      ...matteEventPosterPrices.map(({ width, height, price }): PriceListRow => [
        `Wedding or event sign, ${width} × ${height} in, matte poster only`,
        price,
        [
          ...eventSignAliases(width, height, "wedding poster"),
          ...printSizeAliases("event poster", width, height),
          ...printSizeAliases("birthday poster", width, height),
        ],
      ]),
      [
        "Laser-engraved gifts, including cutting boards, coasters and ornaments",
        "From $15",
        [
          "laser engraved gift",
          "laser engraved gifts",
          "engraved gift",
          "engraved gifts",
          "engraved cutting board",
          "engraved cutting boards",
          "engraved coaster",
          "engraved coasters",
          "engraved ornament",
          "engraved ornaments",
        ],
      ],
      [
        "Acrylic QR and table signs for menus, Google reviews and payments",
        "From $25",
        [
          "acrylic qr",
          "acrylic table sign",
          "acrylic table signs",
          "qr sign",
          "qr signs",
          "qr code sign",
          "qr code signs",
          "menu qr",
          "google review qr",
          "payment qr",
        ],
      ],
    ],
    note: "Welcome signs, seating charts, menus, table numbers, memorial signs, and more for weddings, Jaggo, Mehndi, Maiyan, Haldi, Sangeet, birthdays, baby showers, and graduations. See Poster & Sign Printing for other finishes and corrugated plastic mounting. Please supply your own easel or stand. Pickup in Surrey, BC. Shipping or delivery across Canada is available by quote.",
  },
  {
    id: "banner-printing",
    title: "Banner printing",
    rows: [
      [
        "Banner, 24 × 36 in (2 × 3 ft)",
        "$40",
        printSizeAliases("banner", 24, 36, 3),
      ],
      [
        "Banner, 24 × 48 in (2 × 4 ft)",
        "$50",
        printSizeAliases("banner", 24, 48, 4),
      ],
      [
        "Banner, 24 × 60 in (2 × 5 ft)",
        "$60",
        printSizeAliases("banner", 24, 60, 5),
      ],
      [
        "Banner, 24 × 72 in (2 × 6 ft)",
        "$70",
        printSizeAliases("banner", 24, 72, 6),
      ],
      [
        "Custom banner sizes up to 24 in wide",
        "Quote per order",
        ["custom banner size", "custom banner sizes"],
      ],
    ],
    note: "Printed on tear- and water-resistant matte polypropylene banner media for indoor, window and short-term outdoor use. Grommets are available on request.",
  },
  {
    id: "paper-printing",
    title: "Flyers, brochures, menus & cards",
    rows: [
      quantityPriceRow(
        "Flyers, 5.5 × 8.5 in, double-sided full-colour matte",
        [...printSizeAliases("flyer", 5.5, 8.5), "half letter flyer", "half letter flyers", "half page flyer", "half page flyers"],
        [[50, 35], [100, 55], [250, 99], [500, 169]],
      ),
      quantityPriceRow(
        "Flyers, 8.5 × 11 in, double-sided full-colour matte",
        [...printSizeAliases("flyer", 8.5, 11), "letter size flyer", "letter size flyers", "full page flyer", "full page flyers"],
        [[50, 45], [100, 65], [250, 125], [500, 199]],
      ),
      quantityPriceRow(
        "Tri-fold brochures, 8.5 × 11 in, double-sided",
        ["brochure", "brochures", "tri fold brochure", "tri fold brochures", "trifold brochure", "trifold brochures"],
        [[50, 55], [100, 79], [250, 149]],
      ),
      ["Glossy brochure upgrade", "+$10 per 100", ["glossy brochure", "glossy brochures", "glossy tri fold brochure", "glossy tri fold brochures", "glossy upgrade"]],
      quantityPriceRow(
        "Restaurant menus, 8.5 × 11 in, double-sided and laminated",
        ["menu", "menus", "restaurant menu", "restaurant menus", "laminated menu", "laminated menus"],
        [[10, 59], [25, 119], [50, 199], [100, 349]],
      ),
      quantityPriceRow(
        "Postcards, 4 × 6 in, double-sided",
        ["postcard", "postcards", "post card", "post cards"],
        [[50, 35], [100, 55], [250, 99]],
      ),
      [
        "Greeting cards, invitations, certificates and table tent cards",
        "Quote per order",
        ["greeting card", "greeting cards", "invitation", "invitations", "certificate", "certificates", "table tent", "table tents", "table tent cards"],
      ],
      ["Photo prints up to 13 × 19 in", "Quote per order", ["photo print", "photo prints", "photo printing"]],
    ],
    note: "Minimum 50 flyers. Send print-ready artwork at 300 DPI or higher. Design help costs extra. After artwork approval, allow 1–2 business days for small orders and 3–5 business days for larger orders.",
  },
];

function eventSignAliases(
  width: number,
  height: number,
  format: string,
): string[] {
  return [
    ...printSizeAliases("wedding sign", width, height),
    ...printSizeAliases("event sign", width, height),
    ...printSizeAliases(format, width, height),
    ...[
      "jaggo",
      "mehndi",
      "maiyan",
      "haldi",
      "sangeet",
      "birthday",
      "baby shower",
      "graduation",
    ].flatMap((event) => printSizeAliases(`${event} sign`, width, height)),
    "wedding signage",
    "welcome sign",
    "welcome signs",
    "seating chart",
    "seating charts",
  ];
}

function printSizeAliases(
  item: string,
  width: number,
  length: number,
  lengthInFeet?: number,
): string[] {
  const sizes = [
    `${width}x${length}`,
    `${width} x ${length}`,
    `${width} ${length}`,
  ];
  if (lengthInFeet !== undefined)
    sizes.push(
      `2x${lengthInFeet}`,
      `2 x ${lengthInFeet}`,
      `2 ${lengthInFeet}`,
      `2 x ${lengthInFeet} ft`,
    );
  return [
    item,
    `${item}s`,
    ...sizes.flatMap((size) => [
      `${size} ${item}`,
      `${size} ${item}s`,
      `${item} ${size}`,
      `${item}s ${size}`,
      `${size} inch ${item}`,
    ]),
  ];
}
