import { NextRequest, NextResponse } from "next/server";
import { applyNoStoreHeaders, readSession } from "@/app/lib/session";
import { db } from "@/app/lib/store";
import { VALUATION_PRESETS } from "@/app/lib/valuationEngine";
import { sanitizeUserError } from "@/app/lib/friendlyCopy";
import { BusinessProfileType } from "@/app/types/ecobanco";

export async function GET(request: NextRequest) {
  try {
    const session = readSession(request);
    const valuations = await db.listValuations(session);
    return applyNoStoreHeaders(
      NextResponse.json({
        valuations,
        presets: VALUATION_PRESETS,
      })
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

export async function POST(request: NextRequest) {
  try {
    const session = readSession(request);
    const body = await request.json();

    const businessType: BusinessProfileType =
      body.businessType === "food_fast_turnover" ||
      body.businessType === "services_craft"
        ? body.businessType
        : "retail_stock";

    const valuation = await db.saveBusinessValuation(session, {
      storeName: String(body.storeName || "Mi Puesto en El Alto"),
      ownerName: String(body.ownerName || "Comerciante EcoBanco"),
      zone: String(body.zone || "Villa Exaltación, El Alto"),
      businessType,
      rubro: String(body.rubro || "Comercio popular"),
      yearsOperating: Number(body.yearsOperating ?? 2),
      merchandiseValueBs: Number(body.merchandiseValueBs ?? 0),
      equipmentValueBs: Number(body.equipmentValueBs ?? 0),
      monthlySalesBs: Number(body.monthlySalesBs ?? 0),
      monthlyCostsBs: Number(body.monthlyCostsBs ?? 0),
      digitalQrPct: Number(body.digitalQrPct ?? 25),
      activeDaysPerMonth: Number(body.activeDaysPerMonth ?? 24),
      communityParticipationCount: Number(
        body.communityParticipationCount ?? 2
      ),
      consentShareFinancial: Boolean(body.consentShareFinancial),
    });

    return applyNoStoreHeaders(
      NextResponse.json(
        {
          valuation,
          message:
            "Valoración comercial actualizada y lista para tu Ficha Pre-Ocular Digital.",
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
