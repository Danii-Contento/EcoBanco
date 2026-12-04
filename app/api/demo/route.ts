import { NextRequest, NextResponse } from "next/server";
import {
  applyNoStoreHeaders,
  applySessionCookie,
  createExclusiveBuyerSession,
  createExclusiveMerchantSession,
  createExclusiveRiderSession,
} from "@/app/lib/session";
import { clearMerchantRuntimeCache, db } from "@/app/lib/store";
import { sanitizeUserError } from "@/app/lib/friendlyCopy";

const DEMO_ACCOUNT_IDS = {
  buyer: "usr-demo-vecino-01",
  merchant: "mer-demo-puesto-01",
  rider: "rid-demo-eco-01",
} as const;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const role =
      body.role === "merchant" || body.role === "rider" ? body.role : "buyer";

    clearMerchantRuntimeCache();

    const nextSession =
      role === "merchant"
        ? createExclusiveMerchantSession(DEMO_ACCOUNT_IDS.merchant)
        : role === "rider"
        ? createExclusiveRiderSession(DEMO_ACCOUNT_IDS.rider)
        : createExclusiveBuyerSession(DEMO_ACCOUNT_IDS.buyer);

    const state = await db.getSessionUsers(nextSession);

    const res = NextResponse.json({
      ok: true,
      role,
      buyer: state.buyer,
      merchant: state.merchant,
      rider: state.rider,
      activeBuyerType: state.activeBuyerType,
    });
    return applySessionCookie(res, nextSession);
  } catch (err) {
    return applyNoStoreHeaders(
      NextResponse.json(
        { error: sanitizeUserError(err) },
        { status: 500 }
      )
    );
  }
}
