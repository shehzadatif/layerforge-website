const posterSizes = [
  { width: 12, height: 18 },
  { width: 18, height: 24 },
  { width: 24, height: 36 },
];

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
  const explicitSize = /\b(\d+)\s*x\s*(\d+)\b/.exec(question);
  const knownSize = posterSizes.find(({ width, height }) =>
    question.includes(` ${width} ${height} `),
  );
  const dimension =
    explicitSize ??
    (knownSize
      ? [null, knownSize.width, knownSize.height]
      : /\b(\d+)\s+(\d+)\b/.exec(question));
  const width = Number(dimension?.[1]);
  const height = Number(dimension?.[2]);
  const details = mounts.flatMap((mount) => {
    const sizes = pricedSizes(finish, mount).filter(
      (size) => !dimension || (size.width === width && size.height === height),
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
