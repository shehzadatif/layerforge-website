import { describe, expect, it } from "vitest";

import {
  answerSiteQuestion,
  findChatTopic,
  getChatTopic,
  normalizeChatQuestion,
  type CatalogueItem,
} from "./chatAssistant";

const catalogue: CatalogueItem[] = [
  {
    category: "drinkware",
    name: "Handled travel mugs",
    detail: "Large insulated mugs with handles and lids.",
    terms: "yeti style mugs rambler ramblers travel cup",
  },
  {
    category: "home-office",
    name: "Mouse pads",
    detail: "Logos, artwork, photos, or gaming designs.",
    terms: "desk mat computer office gaming",
  },
  {
    category: "home-office",
    name: "Fridge magnets",
    detail: "Photos, logos, contact details, or small designs.",
    terms: "refrigerator magnet promotional",
  },
  {
    category: "boxes",
    name: "Gift boxes",
    detail: "Names, logos, messages, or artwork on suitable boxes.",
    terms: "present box packaging",
  },
  {
    category: "boxes",
    name: "Wooden boxes",
    detail: "Print or personalize suitable smooth wooden boxes.",
    terms: "wood keepsake storage box",
  },
  {
    category: "labels",
    name: "Custom decals",
    detail:
      "Logos, artwork, text, or branding for vehicles, products, equipment, windows, and other suitable surfaces.",
    terms:
      "automobile automotive car truck vehicle product equipment window glass door wall floor vinyl sticker storefront branding",
  },
];

describe("chat assistant topic matching", () => {
  it("normalizes punctuation and Canadian English questions", () => {
    expect(normalizeChatQuestion("What’s the PRICE?")).toBe("whats the price");
  });

  it.each([
    ["How much would 25 shirts cost?", "pricing"],
    ["Can I bring my own product?", "supplied"],
    ["Where is my order?", "tracking"],
    ["Do you make employee gifts?", "business"],
    ["I need this by next Friday. What is the turnaround?", "turnaround"],
    ["Can you help prepare my logo?", "artwork"],
    ["Do you offer sublimation printing?", "printing-methods"],
    ["Can you do DTF printing?", "printing-methods"],
    ["Do you make replacement parts?", "specialty"],
  ])("matches %s to %s", (question, expectedTopic) => {
    expect(findChatTopic(question)?.id).toBe(expectedTopic);
  });

  it("prefers the most specific matching phrase", () => {
    expect(findChatTopic("I need bulk pricing for staff apparel")?.id).toBe(
      "pricing",
    );
  });

  it("does not match keywords inside unrelated words", () => {
    expect(findChatTopic("Sometimes I draw things")).toBeNull();
  });

  it("returns null for empty or unknown questions", () => {
    expect(findChatTopic("   ")).toBeNull();
    expect(findChatTopic("Can you recommend a movie?")).toBeNull();
  });

  it("retrieves configured topics by id", () => {
    expect(getChatTopic("products")?.actions?.[0]?.href).toBe(
      "/what-we-make",
    );
    expect(getChatTopic("missing")).toBeNull();
  });

  it("answers a product question from the live catalogue data", () => {
    const response = answerSiteQuestion(
      "Can you customize mouse pads?",
      catalogue,
    );

    expect(response.matchedItem).toBe("Mouse pads");
    expect(response.text).toContain("catalogue includes Mouse pads");
    expect(response.actions?.[0]?.href).toBe(
      "/quote/custom-branding-printing?item=Mouse%20pads",
    );
  });

  it.each(["mousepad", "mouse pad", "mousepads", "mouse pads"])(
    "matches the common mouse pad spelling: %s",
    (question) => {
      expect(answerSiteQuestion(question, catalogue).matchedItem).toBe(
        "Mouse pads",
      );
    },
  );

  it("understands common product wording and small typos", () => {
    expect(
      answerSiteQuestion("Do you make Yeti style mugs?", catalogue).matchedItem,
    ).toBe("Handled travel mugs");
    expect(
      answerSiteQuestion("Can you do frdge magnets?", catalogue).matchedItem,
    ).toBe("Fridge magnets");
  });

  it("summarizes a category using current catalogue items", () => {
    const response = answerSiteQuestion("What boxes can you brand?", catalogue);

    expect(response.text).toContain("Gift boxes");
    expect(response.text).toContain("Wooden boxes");
  });

  it("distinguishes a specific product from its broader category", () => {
    const response = answerSiteQuestion("Do you make gift boxes?", catalogue);

    expect(response.matchedItem).toBe("Gift boxes");
    expect(response.text).toContain("catalogue includes Gift boxes");
  });

  it("prioritizes pricing questions over a mentioned product", () => {
    const response = answerSiteQuestion(
      "Are there extra artwork charges for mouse pads?",
      catalogue,
    );

    expect(response.text).toContain("Any extra work");
    expect(response.matchedItem).toBeUndefined();
    expect(response.actions?.[0]?.href).toBe("/pricing");
  });

  it.each(["Can I see your price list?", "How much are car decals?", "What are the rates for mugs?"])(
    "links directly to the price list for pricing questions: %s",
    (question) => {
      expect(answerSiteQuestion(question, catalogue).actions?.[0]?.href).toBe("/pricing");
    },
  );

  it.each([
    ["How much does a mug cost?", ["$10 each", "$8 each"], []],
    ["How much for 50 ceramic mugs?", ["50 or more: $8 each"], []],
    ["What's the price of a T-shirt?", ["front print: $20 each", "front and back print: $25 each"], ["$18 each"]],
    ["What does a T-shirt front and back cost?", ["$25 each"], ["$20 each"]],
    ["How much for a travel mug?", ["Travel mug: Quote based on quantity and design"], ["$10 each"]],
    ["How much for a colour-changing mug?", [], ["$10 each", "Travel mug"]],
    ["What's the price of a mousepad?", ["$10 each", "$7 each"], []],
    ["How much is an 8x10 canvas print?", ["$24.99"], ["$29.99"]],
    ["How much is leather engraving?", ["From $15"], []],
    ["How much is a 24 × 36 poster?", ["Matte poster, unmounted: 24 × 36 in for $20"], ["$25", "$5 per sheet"]],
    ["How much for an 18x24 satin poster on coroplast?", ["Satin photo poster", "18 × 24 in for $40"], ["$35", "$54"]],
    ["How much for 2 24 × 36 satin posters?", ["24 × 36 in for $25"], ["$10", "$15"]],
    ["How much for a 24 × 36 peel-and-stick poster?", ["Adhesive", "24 × 36 in for $30"], ["$20", "$25"]],
    ["How much for a 24 × 36 adhesive poster on foam board?", ["Adhesive", "24 × 36 in for $49"], ["$45", "$54"]],
    ["How much is a 24 × 36 A-frame sidewalk sign?", ["two custom Coroplast posters (front and back): $180", "$50 each", "$99"], []],
    ["What is the price of the A-frame bundle with Coroplast signs?", ["$180"], ["$50", "$99"]],
    ["How much for a 24x36 replacement poster insert for an A-frame?", ["$50 each"], ["$180", "$99"]],
    ["How much for just the stand for a sandwich board?", ["$99"], ["$180", "$50"]],
    ["What is the price of an 18 × 24 A-frame sign?", ["listed A-frame size is 24 × 36 in"], ["$180", "$99", "$50"]],
    ["How much is a 12 × 18 satin foam board poster?", ["quoted per order"], ["$10", "$35"]],
    ["How much are wedding signs?", ["foam board: $30", "foam board: $45", "poster only: $20"], ["$5 per sheet"]],
    ["What is the price of an 18 × 24 corrugated plastic sign?", ["$35"], ["$50", "$5 per sheet"]],
    ["What is the price of a 24 × 36 foam board sign?", ["$45"], ["$30", "$5 per sheet"]],
    ["What is the price of an 18 × 24 wedding poster?", ["poster only: $12"], ["$30", "$45"]],
    ["How much are Mehndi signs?", ["$30", "$45", "poster only: $20"], ["$5 per sheet"]],
    ["What's the price of a 24 × 36 event sign?", ["$45", "poster only: $20"], ["$30", "$5 per sheet"]],
    ["How much for an 18x24 birthday sign?", ["foam board: $30", "poster only: $12"], ["$45", "$20"]],
    ["How much for an acrylic QR code sign?", ["From $25"], ["From $10"]],
    ["How much for laser-engraved gifts?", ["From $15"], ["Quote per order", "cake topper"]],
    ["What is the price of a 24 x 36 banner?", ["$40"], ["$5 per sheet", "$50"]],
    ["How much for a 2 x 6 ft banner?", ["$70"], ["$40"]],
    ["How much are small custom decals?", ["From $5"], ["From $10"]],
    ["How much are battery holders?", ["From $5 to $6 each"], []],
    ["How much for 100 half-page flyers?", ["5.5 × 8.5 in", "$55 for 100 copies"], ["$65", "$169"]],
    ["How much for letter-size flyers?", ["8.5 × 11 in", "$45 / $65 / $125 / $199"], ["$169"]],
    ["How much for 250 brochures?", ["$149 for 250 copies"], ["$79"]],
    ["What is the fee for a glossy brochure upgrade?", ["+$10 per 100"], ["$55"]],
    ["How much are 25 laminated menus?", ["$119 for 25 copies"], ["$349"]],
    ["How much are 100 postcards?", ["$55 for 100 copies"], ["$99"]],
    ["How much for photo prints?", ["up to 13 × 19 in: Quote per order"], ["$25"]],
    ["How much are double-sided decals?", [], ["+$10", "From $5", "From $10"]],
    ["How much for engraved cake toppers?", [], ["From $15"]],
    ["What's the fee for UV-DTF image correction?", ["+$15"], ["$65"]],
  ])("uses published prices and keeps the price list link: %s", (question, expected, excluded) => {
    const response = answerSiteQuestion(question, catalogue);

    for (const value of expected) expect(response.text).toContain(value);
    for (const value of excluded) expect(response.text).not.toContain(value);
    expect(response.actions?.[0]?.href).toBe("/pricing");
  });

  it("explains the available printing methods", () => {
    const response = answerSiteQuestion("What is the difference between DTF and DTG?", catalogue);

    expect(response.text).toContain("DTF and DTG printing for apparel");
    expect(response.actions?.[0]?.href).toContain("#printing-options");
  });

  it.each([
    "Do you print ARCH D?",
    "Can I get 24x36 blueprints?",
    "Can you print floor plans?",
    "How much are blueprints?",
    "Can you print 24 × 36?",
  ])(
    "answers drawing printing questions without catalogue data: %s",
    (question) => {
      const response = answerSiteQuestion(question);

      expect(response.text).toContain("24 × 36 inch sheets");
      expect(response.text).toContain("$5 per sheet");
      expect(response.text).toContain("$15 per sheet");
      expect(response.actions?.[0]?.href).toBe(
        "/quote/custom-branding-printing?item=ARCH%20D%20drawing%20printing",
      );
      expect(response.actions?.[1]?.href).toBe("/architectural-drawing-printing");
      expect(response.actions?.[2]?.href).toBe("/pricing");
    },
  );

  it.each([
    "Do you make decals?",
    "Can I get a decal for my car?",
    "I need branding decals for a product",
    "Can you make equipment decals?",
  ])("explains that custom decals work on many suitable surfaces: %s", (question) => {
    const response = answerSiteQuestion(question, catalogue);

    expect(response.text).toContain(
      "vehicles, products, equipment, windows, walls, floors",
    );
    expect(response.actions?.[0]?.href).toBe("/what-we-make?search=decals");
    expect(response.actions?.[1]?.href).toContain("item=Custom%20decals");
  });
});
