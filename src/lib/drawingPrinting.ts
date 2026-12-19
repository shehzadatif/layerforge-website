export const drawingPrintingName = "ARCH D drawing printing";
export const drawingPrintingDescription = "Print architectural drawings, floor plans, construction plans, and blueprints on 24 × 36 inch sheets.";
export const drawingPrintingHref = "/architectural-drawing-printing";
export const drawingPrintingTurnaround = "Turnaround is 1–3 business days depending on quantity.";
export const drawingPrintingQuoteHref = `/quote/custom-branding-printing?item=${encodeURIComponent(drawingPrintingName)}`;
export const drawingPrintingSheetRates = {
  blackAndWhite: "$5 per sheet",
  colour: "$15 per sheet",
};
export const drawingPrintingPrices = [
  ["ARCH D, 24 × 36 in, black and white", drawingPrintingSheetRates.blackAndWhite],
  ["ARCH D, 24 × 36 in, colour", drawingPrintingSheetRates.colour],
  ["Full plan sets, 10 or more sheets", "Quote per order"],
  ["Smaller sizes, A4, A3 or 11 × 17 in", "Quote per order"],
];
