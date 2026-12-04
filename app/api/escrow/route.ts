import { NextRequest, NextResponse } from "next/server";
import { applyNoStoreHeaders, readSession } from "@/app/lib/session";
import { db } from "@/app/lib/store";
import { sanitizeUserError } from "@/app/lib/friendlyCopy";
import { DeliveryZoneTier, FulfillmentMode } from "@/app/types/ecobanco";

export async function GET() {
  return applyNoStoreHeaders(
    NextResponse.json(
      {
        mode: "web2_zero_custody",
        commissionPct: 0,
        pickupFeeBs: 0,
        deliveryTiersBs: {
          tramo_1: 10,
          tramo_2: 13,
          tramo_3: 18,
        },
      },
      { status: 200 }
    )
  );
}

export async function POST(request: NextRequest) {
  try {
    const session = readSession(request);
    const body = await request.json();
    const {
      action,
      productId,
      buyerType,
      paymentMethod,
      deliveryId,
      orderId,
      deliveryPin,
      quantity,
      specialNotes,
      buyerPin,
      pin,
      fulfillmentMode,
      deliveryZoneTier,
      useMotesCopay,
    } = body;

    if (action === "release") {
      if (!session.buyerId && !session.merchantId) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Solo el comprador dueño del pedido puede confirmar la entrega desde aquí.",
            },
            { status: session.riderId ? 403 : 401 }
          )
        );
      }

      const releaseResult = await db.releaseEscrowByBuyer(session, {
        deliveryId: deliveryId ? String(deliveryId) : undefined,
        orderId: orderId ? String(orderId) : undefined,
        deliveryPin: deliveryPin ? String(deliveryPin) : undefined,
      });

      if (!releaseResult.ok) {
        const statusCode = releaseResult.forbidden ? 403 : 400;
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: sanitizeUserError(releaseResult.error) },
            { status: statusCode }
          )
        );
      }

      const state = await db.getState(session);

      return applyNoStoreHeaders(
        NextResponse.json(
          {
            message:
              "Pago Protegido liberado con éxito (0% comisión). Fondos acreditados a la caserita + Cashback Solidario en MOTES.",
            delivery: releaseResult.delivery,
            order: releaseResult.order,
            rider: releaseResult.rider,
            buyer: state.buyer,
            merchant: state.merchant,
          },
          { status: 200 }
        )
      );
    }

    const resolvedBuyerType: "buyer" | "merchant" =
      buyerType === "merchant" ? "merchant" : "buyer";

    if (resolvedBuyerType === "merchant" && !session.merchantId) {
      return applyNoStoreHeaders(
        NextResponse.json(
          {
            error:
              "Debes iniciar sesión como caserita para usar tu saldo de puesto.",
          },
          { status: session.buyerId || session.riderId ? 403 : 401 }
        )
      );
    }
    if (resolvedBuyerType === "buyer" && !session.buyerId) {
      return applyNoStoreHeaders(
        NextResponse.json(
          {
            error:
              "Completa tus datos de contacto antes de confirmar tu pedido.",
          },
          { status: session.merchantId || session.riderId ? 403 : 401 }
        )
      );
    }

    const products = await db.getProducts({ includeClosed: true });
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return applyNoStoreHeaders(
        NextResponse.json(
          { error: "El producto seleccionado no existe." },
          { status: 404 }
        )
      );
    }

    const resolvedMethod: "fiat" | "motes" | undefined =
      paymentMethod === "fiat" || paymentMethod === "motes"
        ? paymentMethod
        : undefined;

    const resolvedFulfillment: FulfillmentMode =
      fulfillmentMode === "external_delivery"
        ? "external_delivery"
        : "pickup";

    const resolvedZoneTier: DeliveryZoneTier =
      resolvedFulfillment === "pickup"
        ? "pickup"
        : deliveryZoneTier === "tramo_2" || deliveryZoneTier === "tramo_3"
        ? deliveryZoneTier
        : "tramo_1";

    const result = await db.executeEscrow(
      session,
      product.id,
      resolvedBuyerType,
      resolvedMethod,
      {
        quantity: quantity !== undefined ? Number(quantity) : 1,
        specialNotes: specialNotes ? String(specialNotes) : undefined,
        buyerPin:
          buyerPin !== undefined
            ? String(buyerPin)
            : pin !== undefined
            ? String(pin)
            : undefined,
        fulfillmentMode: resolvedFulfillment,
        deliveryZoneTier: resolvedZoneTier,
        useMotesCopay: Boolean(useMotesCopay),
      }
    );
    const state = await db.getState(session);

    if (!result.ok) {
      return applyNoStoreHeaders(
        NextResponse.json(
          {
            error: sanitizeUserError(result.error),
            buyer: state.buyer,
            merchant: state.merchant,
          },
          { status: result.forbidden ? 403 : 400 }
        )
      );
    }

    const safeReceipt = result.receipt
      ? { ...result.receipt, pickupPin: undefined }
      : undefined;
    const safeDelivery = result.delivery
      ? { ...result.delivery, pickup_pin: "" }
      : undefined;

    return applyNoStoreHeaders(
      NextResponse.json(
        {
          receipt: safeReceipt,
          order: result.order,
          delivery: safeDelivery,
          buyer: state.buyer,
          merchant: state.merchant,
        },
        { status: 201 }
      )
    );
  } catch (err) {
    return applyNoStoreHeaders(
      NextResponse.json(
        { error: sanitizeUserError(err) },
        { status: 500 }
      )
    );
  }
}
