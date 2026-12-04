import { NextRequest, NextResponse } from "next/server";
import {
  applyNoStoreHeaders,
  applySessionCookie,
  createEmptySession,
  createExclusiveBuyerSession,
  createExclusiveMerchantSession,
  createExclusiveRiderSession,
  normalizeBolivianPhone,
  readSession,
} from "@/app/lib/session";
import {
  clearMerchantRuntimeCache,
  createEmptyBuyer,
  db,
  MERCHANT_PLANS,
} from "@/app/lib/store";
import { sanitizeUserError } from "@/app/lib/friendlyCopy";
import { MerchantPlanTier, RiderVehicleType } from "@/app/types/ecobanco";

export async function GET(request: NextRequest) {
  try {
    const session = readSession(request);
    const state = await db.getSessionUsers(session);
    return applyNoStoreHeaders(
      NextResponse.json({
        buyer: state.buyer,
        merchant: state.merchant,
        rider: state.rider,
        activeBuyerType: state.activeBuyerType,
      })
    );
  } catch {
    return applyNoStoreHeaders(
      NextResponse.json(
        { error: "No se pudieron cargar los usuarios en este momento." },
        { status: 500 }
      )
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = readSession(request);
    const body = await request.json();
    const {
      action,
      name,
      email,
      storeName,
      ownerName,
      phone,
      deliveryAddress,
      delivery_address,
      referralCode,
      referral_code,
      identifier,
      password,
      pin,
      storeDescription,
      address,
      schedule,
      avatarUrl,
      bankQrUrl,
      isOpen,
      amountBs,
      buyerType,
      vehicleType,
      ciNumber,
      selfieUrl,
      ciPhotoUrl,
      ci_photo_url,
      role,
      purpose,
      orderRef,
      order_ref,
      plan,
    } = body;

    if (
      action === "logout_all" ||
      action === "merchant_logout" ||
      action === "buyer_logout" ||
      action === "rider_logout"
    ) {
      clearMerchantRuntimeCache(session.merchantId);
      const res = NextResponse.json({
        buyer: createEmptyBuyer(),
        merchant: null,
        rider: null,
        activeBuyerType: "buyer" as const,
      });
      return applySessionCookie(res, createEmptySession());
    }

    if (action === "merchant_toggle_open") {
      if (!session.merchantId) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: "No hay sesión activa de comerciante." },
            { status: session.buyerId || session.riderId ? 403 : 401 }
          )
        );
      }
      const result = await db.toggleMerchantOpen(session, Boolean(isOpen));
      if (!result.ok || !result.merchant) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 400 })
        );
      }
      const [state, merchantProducts] = await Promise.all([
        db.getSessionUsers(session),
        db.getProducts({ includeClosed: true, merchantId: session.merchantId }),
      ]);
      return applyNoStoreHeaders(
        NextResponse.json({
          message: result.merchant.isOpen
            ? "Tu puesto ahora está ABIERTO y visible en el Mercado del Barrio."
            : "Tu puesto ahora está CERRADO y oculto temporalmente en el Mercado del Barrio.",
          buyer: state.buyer,
          merchant: result.merchant,
          products: merchantProducts,
          activeBuyerType: state.activeBuyerType,
        })
      );
    }

    if (action === "buyer_phone_login") {
      const normalizedPhone = normalizeBolivianPhone(String(phone || ""));
      if (!normalizedPhone) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Ingresa tu número de WhatsApp de Bolivia (8 dígitos, ej. 76543210).",
            },
            { status: 400 }
          )
        );
      }
      const resolvedPin = String(pin ?? password ?? "");
      const result = await db.loginBuyerByPhone(normalizedPhone, resolvedPin);
      if (!result.ok || !result.buyer) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: result.error },
            { status: result.unauthorized ? 401 : 404 }
          )
        );
      }
      clearMerchantRuntimeCache(session.merchantId);
      const nextSession = createExclusiveBuyerSession(result.buyer.id);
      const state = await db.getSessionUsers(nextSession);
      const res = NextResponse.json({
        buyer: result.buyer,
        merchant: state.merchant,
        rider: state.rider,
        activeBuyerType: state.activeBuyerType,
      });
      return applySessionCookie(res, nextSession);
    }

    if (action === "merchant_register") {
      const normalizedPhone = normalizeBolivianPhone(String(phone || ""));
      if (!normalizedPhone) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Ingresa un número de WhatsApp de Bolivia válido (8 dígitos, ej. 76543210).",
            },
            { status: 400 }
          )
        );
      }
      const result = await db.registerMerchant(
        String(ownerName || ""),
        String(storeName || ""),
        normalizedPhone,
        password !== undefined ? String(password) : undefined
      );

      if (!result.ok || !result.merchant) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 400 })
        );
      }

      clearMerchantRuntimeCache(session.merchantId);
      const nextSession = createExclusiveMerchantSession(result.merchant.id);
      const state = await db.getSessionUsers(nextSession);
      const res = NextResponse.json({
        buyer: state.buyer,
        merchant: result.merchant,
        rider: state.rider,
        activeBuyerType: state.activeBuyerType,
      });
      return applySessionCookie(res, nextSession);
    }

    if (action === "merchant_login") {
      const result = await db.loginMerchant(
        String(identifier || ""),
        String(password || ""),
        phone ? String(phone) : undefined
      );

      if (!result.ok || !result.merchant) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 401 })
        );
      }

      clearMerchantRuntimeCache(session.merchantId);
      const nextSession = createExclusiveMerchantSession(result.merchant.id);
      const state = await db.getSessionUsers(nextSession);
      const res = NextResponse.json({
        buyer: state.buyer,
        merchant: result.merchant,
        rider: state.rider,
        activeBuyerType: state.activeBuyerType,
      });
      return applySessionCookie(res, nextSession);
    }

    if (action === "merchant_update_settings") {
      if (!session.merchantId) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: "No hay sesión activa de comerciante." },
            { status: session.buyerId || session.riderId ? 403 : 401 }
          )
        );
      }
      const result = await db.updateMerchantSettings(session, {
        storeName,
        password,
        storeDescription,
        address,
        schedule,
        avatarUrl,
        bankQrUrl,
        ...(typeof isOpen === "boolean" ? { isOpen } : {}),
      });

      if (!result.ok) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 400 })
        );
      }

      const [state, merchantProducts] = await Promise.all([
        db.getSessionUsers(session),
        db.getProducts({ includeClosed: true, merchantId: session.merchantId }),
      ]);
      return applyNoStoreHeaders(
        NextResponse.json({
          message: "Perfil actualizado correctamente.",
          buyer: state.buyer,
          merchant: result.merchant,
          products: merchantProducts,
          activeBuyerType: state.activeBuyerType,
        })
      );
    }

    if (action === "merchant_upgrade_subscription") {
      if (!session.merchantId) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: "No hay sesión activa de comerciante." },
            { status: session.buyerId || session.riderId ? 403 : 401 }
          )
        );
      }
      const resolvedPlan: Exclude<MerchantPlanTier, "base"> =
        plan === "aliado_pro" ? "aliado_pro" : "impulso";
      const result = await db.upgradeMerchantPlan(session, resolvedPlan);

      if (!result.ok) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 400 })
        );
      }

      const state = await db.getSessionUsers(session);
      const spec = MERCHANT_PLANS[resolvedPlan];
      return applyNoStoreHeaders(
        NextResponse.json({
          message: `¡${spec.name} (${spec.priceBs} Bs/mes) activado! Se sumaron ${spec.vouchers} bonos de co-subsidio de envío (Bs 5 c/u).`,
          buyer: state.buyer,
          merchant: result.merchant,
          activeBuyerType: state.activeBuyerType,
        })
      );
    }

    if (action === "quick_neighbor_login" || action === "lazy_login") {
      const cleanName = String(name || "").trim();
      if (!cleanName) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: "Escribe tu nombre o apodo para continuar." },
            { status: 400 }
          )
        );
      }

      const normalizedPhone = normalizeBolivianPhone(String(phone || ""));
      if (!normalizedPhone) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Ingresa tu número de WhatsApp de Bolivia (8 dígitos, ej. 76543210).",
            },
            { status: 400 }
          )
        );
      }

      const resolvedAddress = String(
        deliveryAddress || delivery_address || ""
      ).trim();
      const resolvedRef = String(referralCode || referral_code || "");
      const resolvedPin = String(pin ?? password ?? "");
      const result = await db.registerOrLoginBuyer({
        name: cleanName,
        email: String(email || ""),
        phone: normalizedPhone,
        pin: resolvedPin,
        deliveryAddress: resolvedAddress,
        referralCode: resolvedRef || undefined,
      });
      if (!result.ok || !result.buyer) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: result.error },
            { status: result.unauthorized ? 401 : 400 }
          )
        );
      }
      clearMerchantRuntimeCache(session.merchantId);
      const nextSession = createExclusiveBuyerSession(result.buyer.id);
      const state = await db.getSessionUsers(nextSession);
      const res = NextResponse.json({
        buyer: result.buyer,
        merchant: state.merchant,
        rider: state.rider,
        activeBuyerType: state.activeBuyerType,
      });
      return applySessionCookie(res, nextSession);
    }

    if (action === "buyer_update_profile") {
      if (!session.buyerId) {
        return applyNoStoreHeaders(
          NextResponse.json(
            { error: "No hay sesión activa de comprador." },
            { status: session.merchantId || session.riderId ? 403 : 401 }
          )
        );
      }

      const normalizedPhone = normalizeBolivianPhone(String(phone || ""));
      if (!normalizedPhone) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Ingresa tu número de WhatsApp de Bolivia (8 dígitos, ej. 76543210).",
            },
            { status: 400 }
          )
        );
      }

      const resolvedAddress = String(
        deliveryAddress || delivery_address || ""
      ).trim();
      const result = await db.updateBuyerProfile(session, {
        name: name !== undefined ? String(name) : undefined,
        email: email !== undefined ? String(email) : undefined,
        phone: normalizedPhone,
        deliveryAddress: resolvedAddress,
      });
      if (!result.ok) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 400 })
        );
      }
      const state = await db.getSessionUsers(session);
      return applyNoStoreHeaders(
        NextResponse.json({
          message: "Datos de contacto y entrega actualizados.",
          buyer: result.buyer,
          merchant: state.merchant,
          activeBuyerType: state.activeBuyerType,
        })
      );
    }

    if (action === "web2_qr_topup") {
      const resolvedPurpose:
        | "fiat_topup"
        | "merchant_impulso"
        | "merchant_aliado_pro" =
        purpose === "merchant_impulso"
          ? "merchant_impulso"
          : purpose === "merchant_aliado_pro"
          ? "merchant_aliado_pro"
          : "fiat_topup";

      const targetRole: "buyer" | "merchant" =
        resolvedPurpose.startsWith("merchant_") || role === "merchant"
          ? "merchant"
          : "buyer";

      const result = await db.executeWeb2QrTopup(session, {
        role: targetRole,
        purpose: resolvedPurpose,
        amountBs: Number(amountBs),
        orderRef: String(orderRef || order_ref || ""),
      });

      if (!result.ok) {
        const statusCode = result.duplicate
          ? 409
          : result.forbidden
          ? 403
          : result.unauthorized
          ? 401
          : 400;
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error: sanitizeUserError(result.error),
              duplicate: Boolean(result.duplicate),
            },
            { status: statusCode }
          )
        );
      }

      const state = await db.getSessionUsers(session);
      const creditedRounded = Math.round(result.creditedBs ?? Number(amountBs));
      const successMessage =
        resolvedPurpose === "merchant_impulso"
          ? "¡Plan Impulso (45 Bs/mes) activado con QR Simple!"
          : resolvedPurpose === "merchant_aliado_pro"
          ? "¡Plan Aliado Pro (95 Bs/mes) activado con QR Simple!"
          : `¡Recarga de ${creditedRounded} Bs acreditada en tu libreta!`;

      return applyNoStoreHeaders(
        NextResponse.json({
          message: successMessage,
          creditedBs: result.creditedBs,
          qrReference: result.qrReference,
          buyer: state.buyer,
          merchant: state.merchant,
          activeBuyerType: state.activeBuyerType,
        })
      );
    }

    if (action === "rider_login") {
      const result = await db.loginRider(
        String(identifier || phone || ""),
        String(password || body.pin || body.secret || "")
      );
      if (!result.ok || !result.rider) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 401 })
        );
      }
      clearMerchantRuntimeCache(session.merchantId);
      const nextSession = createExclusiveRiderSession(result.rider.id);
      const res = NextResponse.json({
        rider: result.rider,
        buyer: createEmptyBuyer(),
        merchant: null,
      });
      return applySessionCookie(res, nextSession);
    }

    if (action === "rider_onboarding" || action === "rider_verify") {
      const normalizedPhone = normalizeBolivianPhone(String(phone || ""));
      if (!normalizedPhone) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Ingresa un número de WhatsApp de Bolivia válido (8 dígitos, ej. 76543210).",
            },
            { status: 400 }
          )
        );
      }
      const resolvedVehicle: RiderVehicleType =
        vehicleType === "moto_electrica" ? "moto_electrica" : "bicicleta";
      const resolvedCiPhoto = String(ciPhotoUrl || ci_photo_url || "");
      const result = await db.registerOrUpdateRider({
        name: String(name || ""),
        phone: normalizedPhone,
        vehicleType: resolvedVehicle,
        address: String(address || ""),
        ciNumber: String(ciNumber || ""),
        password: String(password || body.pin || ""),
        selfieUrl: String(selfieUrl || ""),
        ciPhotoUrl: resolvedCiPhoto,
      });
      if (!result.ok || !result.rider) {
        return applyNoStoreHeaders(
          NextResponse.json({ error: result.error }, { status: 400 })
        );
      }
      clearMerchantRuntimeCache(session.merchantId);
      const nextSession = createExclusiveRiderSession(result.rider.id);
      const state = await db.getSessionUsers(nextSession);
      const res = NextResponse.json({
        rider: result.rider,
        buyer: state.buyer,
        merchant: state.merchant,
        activeBuyerType: state.activeBuyerType,
      });
      return applySessionCookie(res, nextSession);
    }

    if (action === "set_buyer_type") {
      const nextType: "buyer" | "merchant" =
        buyerType === "merchant" ? "merchant" : "buyer";
      if (nextType === "merchant" && !session.merchantId) {
        return applyNoStoreHeaders(
          NextResponse.json(
            {
              error:
                "Solo una caserita autenticada puede cambiar al modo comerciante.",
            },
            { status: 403 }
          )
        );
      }
      const nextSession =
        nextType === "merchant" && session.merchantId
          ? createExclusiveMerchantSession(session.merchantId)
          : session.buyerId
          ? createExclusiveBuyerSession(session.buyerId)
          : createEmptySession();
      const state = await db.getSessionUsers(nextSession);
      const res = NextResponse.json({
        buyer: state.buyer,
        merchant: state.merchant,
        activeBuyerType: state.activeBuyerType,
      });
      return applySessionCookie(res, nextSession);
    }

    return applyNoStoreHeaders(
      NextResponse.json({ error: "Acción no reconocida." }, { status: 400 })
    );
  } catch (err) {
    return applyNoStoreHeaders(
      NextResponse.json({ error: sanitizeUserError(err) }, { status: 500 })
    );
  }
}
