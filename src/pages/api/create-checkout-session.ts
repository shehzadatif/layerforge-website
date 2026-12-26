import type { APIRoute } from "astro";

import { isSameOriginRequest } from "../../lib/isSameOriginRequest";
import {
  createOrder,
  createOrderItems,
  updateStripeSession,
  type CustomerInfo,
} from "../../lib/orders";
import { getShippingCost, SHIPPING_RATES } from "../../lib/shipping";
import {
  getMultiPackageShippingRates,
  StallionError,
  type StallionPackage,
  type ShippingRate,
} from "../../lib/stallion";
import { stripe } from "../../lib/stripe";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import {
  formatProductionDuration,
  getEstimatedReadyDate,
  getOrderProductionDays,
} from "../../lib/productionEstimate";
import {
  calculateBulkDiscount,
  getDiscountedUnitPriceCents,
} from "../../lib/bulkDiscount";
import { getBulkDiscountConfig } from "../../lib/bulkDiscountServer";
import { calculateSalesTaxes } from "../../lib/taxConfig";
import { getSalesTaxConfig } from "../../lib/taxConfigServer";
import { getCheckoutTaxRateIds } from "../../lib/stripeTaxRates";
import { estimateShipmentPackagesForItems } from "../../lib/shippingPackingServer";
import { getApparelPrintPricingConfig } from "../../lib/apparelPrintPricingServer";
import {
  ApparelDesignValidationError,
  getApparelUnitPriceCents,
  getProductApparelPrintPricing,
  parseApparelDesignData,
  type ApparelDesignData,
} from "../../lib/apparelDesigner";

export const prerender = false;

const MAX_CART_LINES = 50;
const MAX_QUANTITY_PER_LINE = 5_000;

interface RequestedCheckoutItem {
  id?: unknown;
  variantId?: unknown;
  materialId?: unknown;
  quantity?: unknown;
  price?: unknown;
  design?: unknown;
}

interface MaterialRecord {
  id: string;
  name: string;
  markup_percent: number | string | null;
  default_production_days: number | string | null;
}

interface ProductMaterialRecord {
  material_id: string;
  materials: MaterialRecord | MaterialRecord[] | null;
}

interface ProductVariantRecord {
  id: string;
  option_value: string | null;
  price: number | string | null;
  active: boolean | null;
  apparel_garment_type: "t-shirt" | "hoodie" | null;
  apparel_quality: string | null;
  apparel_color_name: string | null;
  apparel_color_hex: string | null;
  apparel_size: string | null;
  inventory_quantity: number | null;
}

interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  price: number | string | null;
  sale_price: number | string | null;
  status: string | null;
  bulk_discount_eligible: boolean | null;
  allow_bulk_discount_on_sale: boolean | null;
  apparel_designer_enabled: boolean | null;
  apparel_back_print_price: number | string | null;
  product_materials: ProductMaterialRecord[] | null;
  product_variants: ProductVariantRecord[] | null;
}

interface TrustedCheckoutItem {
  id: string;
  name: string;
  variantId?: string;
  variantName?: string;
  materialId: string;
  materialName: string;
  quantity: number;
  price: number;
  productionDays: number;
  unitPriceCents: number;
  bulkDiscountEligible: boolean;
  designData?: ApparelDesignData;
}

class CheckoutRequestError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code = "INVALID_CHECKOUT",
  ) {
    super(message);
  }
}

function textValue(
  value: unknown,
  label: string,
  maxLength: number,
  required = true,
): string {
  const text = typeof value === "string" ? value.trim() : "";

  if (required && !text) {
    throw new CheckoutRequestError(`${label} is required.`);
  }

  if (text.length > maxLength) {
    throw new CheckoutRequestError(`${label} is too long.`);
  }

  return text;
}

function validateCustomer(value: unknown): CustomerInfo {
  if (!value || typeof value !== "object") {
    throw new CheckoutRequestError("Customer information is required.");
  }

  const input = value as Record<string, unknown>;
  const email = textValue(input.email, "Email", 254).toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new CheckoutRequestError("Enter a valid email address.");
  }

  const deliveryMethod = textValue(input.deliveryMethod, "Delivery method", 20);

  if (deliveryMethod !== "shipping" && deliveryMethod !== "pickup") {
    throw new CheckoutRequestError("Select a valid delivery method.");
  }

  const requestedProvince = textValue(
    input.province,
    "Province",
    2,
  ).toUpperCase();

  if (!(requestedProvince in SHIPPING_RATES)) {
    throw new CheckoutRequestError("Select a supported Canadian province.");
  }

  const shipping = deliveryMethod === "shipping";
  const postalCode = textValue(
    input.postalCode,
    "Postal code",
    10,
    shipping,
  ).toUpperCase();

  if (shipping && !/^[A-Z]\d[A-Z][ -]?\d[A-Z]\d$/.test(postalCode)) {
    throw new CheckoutRequestError("Enter a valid Canadian postal code.");
  }

  return {
    firstName: textValue(input.firstName, "First name", 80),
    lastName: textValue(input.lastName, "Last name", 80),
    email,
    phone: textValue(input.phone, "Phone number", 30),
    address: textValue(input.address, "Street address", 160, shipping),
    unit: textValue(input.unit, "Unit", 40, false),
    city: textValue(input.city, "City", 80, shipping),
    province: shipping ? requestedProvince : "BC",
    postalCode: shipping ? postalCode : "",
    deliveryMethod,
  };
}

function getMaterial(relation: ProductMaterialRecord): MaterialRecord | null {
  if (Array.isArray(relation.materials)) {
    return relation.materials[0] ?? null;
  }

  return relation.materials;
}

async function buildTrustedItems(
  requestedItems: RequestedCheckoutItem[],
): Promise<TrustedCheckoutItem[]> {
  const apparelPrintPricing = await getApparelPrintPricingConfig();
  if (requestedItems.length === 0 || requestedItems.length > MAX_CART_LINES) {
    throw new CheckoutRequestError(
      "The cart must contain between 1 and 50 items.",
    );
  }

  const normalizedItems = requestedItems.map((item) => {
    const id = textValue(item?.id, "Product", 100);
    const variantId = textValue(item?.variantId, "Variant", 100, false);
    const materialId = textValue(item?.materialId, "Material", 100);
    const quantity = Number(item?.quantity);
    const displayedPrice = Number(item?.price);

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY_PER_LINE
    ) {
      throw new CheckoutRequestError(
        `Quantity must be between 1 and ${MAX_QUANTITY_PER_LINE}.`,
      );
    }

    if (!Number.isFinite(displayedPrice) || displayedPrice <= 0) {
      throw new CheckoutRequestError(
        "The cart contains an invalid displayed price.",
      );
    }

    return {
      id,
      variantId,
      materialId,
      quantity,
      displayedPriceCents: Math.round(displayedPrice * 100),
      design: item?.design,
    };
  });

  const productIds = [...new Set(normalizedItems.map((item) => item.id))];

  const { data, error } = await supabaseAdmin
    .from("products")
    .select(
      `
      id,
      name,
      slug,
      price,
      sale_price,
      status,
      bulk_discount_eligible,
      allow_bulk_discount_on_sale,
      apparel_designer_enabled,
      apparel_back_print_price,
      product_variants(
        id,
        option_value,
        price,
        active,
        apparel_garment_type,
        apparel_quality,
        apparel_color_name,
        apparel_color_hex,
        apparel_size,
        inventory_quantity
      ),
      product_materials(
        material_id,
        materials(
          id,
          name,
          markup_percent,
          default_production_days
        )
      )
    `,
    )
    .in("id", productIds);

  if (error) {
    console.error("Unable to validate checkout products.", {
      productIds,
      error,
    });

    throw new Error("Product validation failed.");
  }

  const products = new Map(
    ((data ?? []) as ProductRecord[]).map((product) => [
      String(product.id),
      product,
    ]),
  );

  return normalizedItems.map((requestedItem) => {
    const product = products.get(requestedItem.id);

    if (!product || product.status !== "Active") {
      throw new CheckoutRequestError(
        "A product in your cart is no longer available.",
        409,
        "PRODUCT_UNAVAILABLE",
      );
    }

    const regularPrice = Number(product.price);
    const salePrice = Number(product.sale_price);
    const selectedVariant = requestedItem.variantId
      ? (product.product_variants ?? []).find(
          (variant) =>
            String(variant.id) === requestedItem.variantId &&
            variant.active !== false,
        )
      : null;

    if (requestedItem.variantId && !selectedVariant) {
      throw new CheckoutRequestError(
        `The selected variant is unavailable for ${product.name}.`,
        409,
        "VARIANT_UNAVAILABLE",
      );
    }

    const variantPrice = Number(selectedVariant?.price);
    const basePrice = selectedVariant
      ? variantPrice
      : Number.isFinite(salePrice) && salePrice > 0
        ? salePrice
        : regularPrice;
    const usesSalePrice =
      !selectedVariant && Number.isFinite(salePrice) && salePrice > 0;
    const isApparelInventoryVariant = Boolean(
      selectedVariant?.apparel_garment_type,
    );
    const relation = (product.product_materials ?? []).find(
      (item) => String(item.material_id) === requestedItem.materialId,
    );
    const relatedMaterial = relation ? getMaterial(relation) : null;
    const isDedicatedApparelPrint =
      product.apparel_designer_enabled === true &&
      isApparelInventoryVariant &&
      requestedItem.materialId === "apparel-dtf-print";
    const material = isDedicatedApparelPrint
      ? {
          id: "apparel-dtf-print",
          name: "DTF apparel print",
          markup_percent: 0,
          default_production_days: 3,
        }
      : relatedMaterial;

    if (!material) {
      throw new CheckoutRequestError(
        `The selected material is unavailable for ${product.name}.`,
        409,
        "MATERIAL_UNAVAILABLE",
      );
    }
    const markupPercent = isApparelInventoryVariant
      ? 0
      : Number(material.markup_percent ?? 0);

    if (
      !Number.isFinite(basePrice) ||
      basePrice <= 0 ||
      !Number.isFinite(markupPercent) ||
      markupPercent <= -100
    ) {
      throw new CheckoutRequestError(
        `Pricing is unavailable for ${product.name}.`,
        409,
        "PRICING_UNAVAILABLE",
      );
    }

    const standardUnitPriceCents = Math.round(
      basePrice * (1 + markupPercent / 100) * 100,
    );

    let designData: ApparelDesignData | undefined;
    if (product.apparel_designer_enabled === true) {
      try {
        designData = parseApparelDesignData(requestedItem.design);
      } catch (error) {
        if (error instanceof ApparelDesignValidationError) {
          throw new CheckoutRequestError(error.message);
        }
        throw error;
      }

      const expectedQuality =
        selectedVariant?.apparel_quality ??
        selectedVariant?.option_value ??
        "Standard";
      if (designData.quality !== expectedQuality) {
        throw new CheckoutRequestError(
          `The selected quality is invalid for ${product.name}.`,
          409,
          "VARIANT_UNAVAILABLE",
        );
      }
      if (isApparelInventoryVariant) {
        const matchesInventory =
          designData.garmentType === selectedVariant?.apparel_garment_type &&
          designData.colorName === selectedVariant?.apparel_color_name &&
          designData.colorHex.toUpperCase() ===
            selectedVariant?.apparel_color_hex?.toUpperCase() &&
          designData.size === selectedVariant?.apparel_size;
        if (!matchesInventory) {
          throw new CheckoutRequestError(
            `The selected apparel combination is unavailable for ${product.name}.`,
            409,
            "VARIANT_UNAVAILABLE",
          );
        }
        if (
          Number(selectedVariant?.inventory_quantity ?? 0) <
          requestedItem.quantity
        ) {
          throw new CheckoutRequestError(
            `Only ${Number(selectedVariant?.inventory_quantity ?? 0)} of this ${product.name} combination remain in stock.`,
            409,
            "INSUFFICIENT_INVENTORY",
          );
        }
      }
    } else if (requestedItem.design) {
      throw new CheckoutRequestError(
        `${product.name} does not support custom artwork.`,
      );
    }

    const backPrintPrice = Number(product.apparel_back_print_price ?? 8);
    if (
      designData &&
      (!Number.isFinite(backPrintPrice) || backPrintPrice < 0)
    ) {
      throw new CheckoutRequestError(
        `Pricing is unavailable for ${product.name}.`,
        409,
        "PRICING_UNAVAILABLE",
      );
    }

    const unitPriceCents = designData
      ? getApparelUnitPriceCents(
          standardUnitPriceCents,
          Math.round(backPrintPrice * 100),
          designData,
          getProductApparelPrintPricing(product.slug, apparelPrintPricing),
        )
      : standardUnitPriceCents;

    if (unitPriceCents <= 0) {
      throw new CheckoutRequestError(
        `Pricing is unavailable for ${product.name}.`,
        409,
        "PRICING_UNAVAILABLE",
      );
    }

    if (requestedItem.displayedPriceCents !== unitPriceCents) {
      throw new CheckoutRequestError(
        `The price of ${product.name} has changed. Remove it from your cart and add it again before checking out.`,
        409,
        "CART_PRICE_CHANGED",
      );
    }

    const productionDays = Number(material.default_production_days ?? 0);

    return {
      id: String(product.id),
      name: String(product.name),
      ...(selectedVariant
        ? {
            variantId: String(selectedVariant.id),
            variantName: designData
              ? [
                  String(
                    selectedVariant.apparel_quality ??
                      selectedVariant.option_value ??
                      "Variant",
                  ),
                  designData.colorName,
                  `Size ${designData.size}`,
                ].join(" · ")
              : String(selectedVariant.option_value ?? "Variant"),
          }
        : designData
          ? {
              variantName: [
                "Standard",
                designData.colorName,
                `Size ${designData.size}`,
              ].join(" · "),
            }
          : {}),
      materialId: String(material.id),
      materialName: String(material.name),
      quantity: requestedItem.quantity,
      price: unitPriceCents / 100,
      productionDays:
        Number.isFinite(productionDays) && productionDays >= 0
          ? Math.round(productionDays)
          : 0,
      unitPriceCents,
      bulkDiscountEligible:
        product.bulk_discount_eligible === true &&
        (!usesSalePrice || product.allow_bulk_discount_on_sale === true),
      designData,
    };
  });
}

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      {
        error: "Invalid request origin.",
        code: "INVALID_ORIGIN",
      },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    const requestedItems = Array.isArray(body?.items)
      ? (body.items as RequestedCheckoutItem[])
      : [];

    if (body?.termsAccepted !== true) {
      throw new CheckoutRequestError(
        "You must review and accept the Terms & Policies.",
      );
    }

    const customer = validateCustomer(body?.customer);
    const requestedShippingService = textValue(
      body?.shippingRate?.service,
      "Shipping service",
      120,
      customer.deliveryMethod === "shipping",
    );
    const requestedShippingAmountCents = Number(
      body?.shippingRate?.amountCents,
    );

    if (
      customer.deliveryMethod === "shipping" &&
      (!Number.isInteger(requestedShippingAmountCents) ||
        requestedShippingAmountCents <= 0)
    ) {
      throw new CheckoutRequestError("Select a valid shipping rate.");
    }
    const [trustedItems, bulkDiscountConfig, salesTaxConfig] =
      await Promise.all([
        buildTrustedItems(requestedItems),
        getBulkDiscountConfig(),
        getSalesTaxConfig(),
      ]);
    const pricing = calculateBulkDiscount(trustedItems, bulkDiscountConfig);
    const checkoutItems = trustedItems.map((item) => {
      const discountedUnitPriceCents = getDiscountedUnitPriceCents(
        item.unitPriceCents,
        item.bulkDiscountEligible ? pricing.discountPercentage : 0,
      );

      return {
        ...item,
        originalUnitPriceCents: item.unitPriceCents,
        unitPriceCents: discountedUnitPriceCents,
        price: discountedUnitPriceCents / 100,
      };
    });

    const subtotalCents = pricing.discountedSubtotalCents;
    const orderStartTime = new Date();
    const subtotal = subtotalCents / 100;
    const productionDays = getOrderProductionDays(checkoutItems);
    const estimatedReadyDate = getEstimatedReadyDate(
      orderStartTime,
      productionDays,
    );

    customer.materialSummary = [
      ...new Set(checkoutItems.map((item) => item.materialName)),
    ].join(", ");

    let selectedShippingRate: ShippingRate | null = null;
    let selectedShippingPackages: StallionPackage[] = [];

    if (customer.deliveryMethod === "shipping") {
      const packingItems = checkoutItems.map((item) => ({
        productId: item.id,
        variantId: item.variantId,
        quantity: item.quantity,
      }));
      const totalQuantity = packingItems.reduce(
        (total, item) => total + item.quantity,
        0,
      );
      const shipmentPackages =
        await estimateShipmentPackagesForItems(packingItems);
      selectedShippingPackages = shipmentPackages;
      const shippingRates = await getMultiPackageShippingRates(
        {
          name: `${customer.firstName} ${customer.lastName}`,
          address1: customer.address,
          address2: customer.unit || undefined,
          city: customer.city,
          provinceCode: customer.province as keyof typeof SHIPPING_RATES,
          postalCode: customer.postalCode,
        },
        shipmentPackages,
        totalQuantity,
      );

      selectedShippingRate =
        shippingRates.find(
          (rate) => rate.service === requestedShippingService,
        ) ?? null;

      if (!selectedShippingRate) {
        throw new CheckoutRequestError(
          "That shipping rate is no longer available. Please refresh the rates and choose again.",
          409,
          "SHIPPING_RATE_CHANGED",
        );
      }

      if (selectedShippingRate.amountCents !== requestedShippingAmountCents) {
        throw new CheckoutRequestError(
          "The shipping price has changed. Please refresh the rates and choose again.",
          409,
          "SHIPPING_RATE_CHANGED",
        );
      }
    }

    const shippingCost =
      selectedShippingRate?.amountCents != null
        ? selectedShippingRate.amountCents / 100
        : getShippingCost(
            customer.deliveryMethod,
            customer.province as keyof typeof SHIPPING_RATES,
          );

    if (
      customer.deliveryMethod === "shipping" &&
      (!Number.isFinite(shippingCost) || shippingCost <= 0)
    ) {
      throw new CheckoutRequestError(
        "Shipping is unavailable for the selected province.",
      );
    }

    const shippingCostCents = Math.round(shippingCost * 100);
    const taxes = calculateSalesTaxes(
      subtotalCents + shippingCostCents,
      customer.province,
      salesTaxConfig,
    );
    const taxRateIds = await getCheckoutTaxRateIds(
      customer.province,
      salesTaxConfig,
    );

    const baseUrl = import.meta.env.PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");

    if (!baseUrl) {
      throw new Error("Missing PUBLIC_SITE_URL environment variable.");
    }

    const order = await createOrder(
      customer,
      subtotal,
      selectedShippingRate
        ? {
            carrier: selectedShippingRate.carrier,
            service: selectedShippingRate.service,
            serviceName: selectedShippingRate.serviceName,
          }
        : undefined,
      selectedShippingPackages,
    );
    await createOrderItems(order.id, checkoutItems);

    const stripeCustomer =
      customer.deliveryMethod === "shipping"
        ? await stripe.customers.create({
            email: customer.email,
            name: `${customer.firstName} ${customer.lastName}`,
            phone: customer.phone,
            address: {
              line1: customer.address,
              line2: customer.unit || undefined,
              city: customer.city,
              state: customer.province,
              postal_code: customer.postalCode,
              country: "CA",
            },
            shipping: {
              name: `${customer.firstName} ${customer.lastName}`,
              phone: customer.phone,
              address: {
                line1: customer.address,
                line2: customer.unit || undefined,
                city: customer.city,
                state: customer.province,
                postal_code: customer.postalCode,
                country: "CA",
              },
            },
            metadata: {
              orderId: order.id,
            },
          })
        : await stripe.customers.create({
            email: customer.email,
            address: {
              city: "Surrey",
              state: "BC",
              country: "CA",
            },
            metadata: {
              orderId: order.id,
              pickup: "true",
            },
          });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer: stripeCustomer.id,
      custom_text: {
        submit: {
          message:
            "Final sale: By completing payment, you acknowledge that this order is non-refundable, except where a refund is required by applicable law.",
        },
      },
      billing_address_collection: "required",
      metadata: {
        orderId: order.id,
        termsAccepted: "true",
        termsVersion: "2026-07-20",
        refundPolicyAccepted: "true",
        productionDays: String(productionDays),
        bulkDiscountPercentage: String(pricing.discountPercentage),
        bulkDiscountCents: String(pricing.discountCents),
        originalSubtotalCents: String(pricing.subtotalCents),
        totalItemQuantity: String(pricing.totalQuantity),
        eligibleItemQuantity: String(pricing.eligibleQuantity),
        taxCalculationVersion: "admin-config-v1",
        merchandiseSubtotalCents: String(subtotalCents),
        shippingCents: String(shippingCostCents),
        shippingService: selectedShippingRate?.service ?? "pickup",
        shippingCarrier: selectedShippingRate?.carrier ?? "pickup",
        shippingServiceName:
          selectedShippingRate?.serviceName ?? "Local pickup",
        shippingRateSource: selectedShippingRate?.source ?? "pickup",
        gstRate: String(taxes.gstRate),
        gstAmountCents: String(taxes.gstAmountCents),
        pstRate: String(taxes.pstRate),
        pstAmountCents: String(taxes.pstAmountCents),
        ...(estimatedReadyDate
          ? {
              estimatedReadyDate: estimatedReadyDate.toISOString().slice(0, 10),
            }
          : {}),
      },
      line_items: [
        ...checkoutItems.map((item) => ({
          price_data: {
            currency: "cad" as const,
            product_data: {
              name: item.variantName
                ? `${item.name} — ${item.variantName}`
                : item.name,
              description: [
                item.materialName,
                item.productionDays
                  ? `${formatProductionDuration(item.productionDays)} production`
                  : "",
                pricing.discountPercentage > 0 && item.bulkDiscountEligible
                  ? `${pricing.discountPercentage}% bulk discount applied`
                  : "",
              ]
                .filter(Boolean)
                .join(" · "),
            },
            unit_amount: item.unitPriceCents,
          },
          quantity: item.quantity,
          tax_rates: taxRateIds,
        })),
        ...(shippingCostCents > 0
          ? [
              {
                price_data: {
                  currency: "cad" as const,
                  product_data: {
                    name: `Shipping to ${customer.province}`,
                    description: selectedShippingRate
                      ? `${selectedShippingRate.carrier} — ${selectedShippingRate.serviceName}`
                      : "Shipping",
                  },
                  unit_amount: shippingCostCents,
                },
                quantity: 1,
                tax_rates: taxRateIds,
              },
            ]
          : []),
      ],
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout/cancel`,
    });

    await updateStripeSession(order.id, session.id);

    return Response.json({
      url: session.url,
    });
  } catch (error) {
    if (error instanceof CheckoutRequestError) {
      return Response.json(
        {
          error: error.message,
          code: error.code,
        },
        { status: error.status },
      );
    }

    if (error instanceof StallionError) {
      return Response.json(
        {
          error: error.message,
          code: "SHIPPING_RATE_FAILED",
        },
        { status: error.status },
      );
    }

    console.error("Unable to create checkout session.", {
      error,
    });

    return Response.json(
      {
        error: "Unable to create checkout session.",
        code: "CHECKOUT_FAILED",
      },
      { status: 500 },
    );
  }
};
