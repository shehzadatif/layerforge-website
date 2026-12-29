const posterSizes = [
  { width: 12, height: 18 },
  { width: 18, height: 24 },
  { width: 24, height: 36 },
];

export const aFramePrintingPrices = {
  bundle: [
    "A-frame sidewalk sign, 24 × 36 in, metal frame and two custom Coroplast posters (front and back)",
    "$180",
  ],
  insert: [
    "A-frame replacement insert, 24 × 36 in Coroplast poster",
    "$50 each",
  ],
  stand: ["A-frame metal stand only, 24 × 36 in", "$99"],
} as const;

export const posterMounts = {
  unmounted: "unmounted",
  foamBoard: "mounted on foam board",
  coroplast: "mounted on corrugated plastic (Coroplast)",
} as const;

type PosterMount = keyof typeof posterMounts;

const posterFinishes = {
  matte: {
    label: "Matte poster",
    prices: {
      unmounted: [8, 12, 20],
      foamBoard: [null, 30, 45],
      coroplast: [null, 35, 50],
    },
  },
  satin: {
    label: "Satin photo poster",
    prices: {
      unmounted: [10, 15, 25],
      foamBoard: [null, 35, 49],
      coroplast: [null, 40, 54],
    },
  },
  adhesive: {
    label: "Adhesive peel & stick poster",
    prices: {
      unmounted: [12, 20, 30],
      foamBoard: [null, 40, 49],
      coroplast: [null, 45, 54],
    },
  },
};

function pricedSizes(
  finish: (typeof posterFinishes)[keyof typeof posterFinishes],
  mount: PosterMount,
) {
  return posterSizes.flatMap((size, index) => {
    const price = finish.prices[mount][index];
    return price == null ? [] : [{ ...size, price: `$${price}` }];
  });
}

export const matteEventPosterPrices = pricedSizes(
  posterFinishes.matte,
  "unmounted",
);
export const matteEventFoamBoardPrices = pricedSizes(
  posterFinishes.matte,
  "foamBoard",
);

export const posterPrintingPrices = Object.values(posterFinishes).flatMap(
  (finish) =>
    (Object.keys(posterMounts) as PosterMount[]).map((mount) => {
      const sizes = pricedSizes(finish, mount);
      return [
        `${finish.label}, ${posterMounts[mount]}, ${sizes.map(({ width, height }) => `${width} × ${height}`).join(" / ")} in`,
        sizes.map(({ price }) => price).join(" / "),
      ] as const;
    }),
);

export function getPosterPriceDetails(question: string): string | undefined {
  if (
    /\b(?:a frame|aframe|sidewalk signs?|sandwich boards?|sandwich signs?)\b/.test(
      question,
    )
  ) {
    const size = getRequestedPosterSize(question);
    if (size && (size.width !== 24 || size.height !== 36)) {
      return "The listed A-frame size is 24 × 36 in. Ask for a quote for a different size.";
    }
    const standOnly =
      /\b(?:stand|frame) only\b|\b(?:only the|just the) (?:frame|stand)\b|\bwithout (?:posters|inserts)\b/.test(
        question,
      );
    const insert = /\b(?:replacement|inserts?|refills?)\b/.test(question);
    const bundle = /\b(?:bundle|complete|package)\b/.test(question);
    const rows = standOnly
      ? [aFramePrintingPrices.stand]
      : bundle
        ? [aFramePrintingPrices.bundle]
        : insert
          ? [aFramePrintingPrices.insert]
          : Object.values(aFramePrintingPrices);
    return rows.map(([item, price]) => `${item}: ${price}.`).join(" ");
  }

  const asksAboutPoster = /\bposters?\b/.test(question);
  const coroplast = /\b(?:coroplast|corrugated plastic|coro)\b/.test(question);
  const foamBoard = /\b(?:foam ?board|foam ?core)\b/.test(question);
  const satin = /\b(?:satin|photo posters?)\b/.test(question);
  const adhesive = /\b(?:adhesive|peel (?:and )?stick)\b/.test(question);
  const matte = /\bmatte\b/.test(question);

  if (
    !asksAboutPoster &&
    !(
      (coroplast || foamBoard || satin || adhesive) &&
      /\bsigns?\b/.test(question)
    )
  )
    return undefined;
  if (/\bcustom (?:poster|sign) sizes?\b/.test(question)) return undefined;
  // Plain event-sign requests use the dedicated matte wedding and event rows.
  if (
    !coroplast &&
    !foamBoard &&
    !satin &&
    !adhesive &&
    !matte &&
    /\b(?:wedding|event|birthday) posters?\b/.test(question)
  )
    return undefined;

  const finish = adhesive
    ? posterFinishes.adhesive
    : satin
      ? posterFinishes.satin
      : posterFinishes.matte;
  const mounts: PosterMount[] = coroplast
    ? ["coroplast"]
    : foamBoard
      ? ["foamBoard"]
      : /\bmounted\b/.test(question)
        ? ["foamBoard", "coroplast"]
        : ["unmounted"];
  const dimension = getRequestedPosterSize(question);
  const details = mounts.flatMap((mount) => {
    const sizes = pricedSizes(finish, mount).filter(
      (size) =>
        !dimension ||
        (size.width === dimension.width && size.height === dimension.height),
    );
    if (!sizes.length) return [];
    const rates = sizes
      .map((size) => `${size.width} × ${size.height} in for ${size.price}`)
      .join(", ");
    return [`${finish.label}, ${posterMounts[mount]}: ${rates}.`];
  });
  return (
    details.join(" ") || "That size and finish combination is quoted per order."
  );
}

function getRequestedPosterSize(question: string) {
  const explicitSize = /\b(\d+)\s*x\s*(\d+)\b/.exec(question);
  if (explicitSize)
    return { width: Number(explicitSize[1]), height: Number(explicitSize[2]) };
  const knownSize = posterSizes.find(({ width, height }) =>
    ` ${question} `.includes(` ${width} ${height} `),
  );
  if (knownSize) return knownSize;
  const numericPair = /\b(\d+)\s+(\d+)\b/.exec(question);
  return numericPair
    ? { width: Number(numericPair[1]), height: Number(numericPair[2]) }
    : undefined;
}
