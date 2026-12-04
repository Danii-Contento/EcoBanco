import { NextRequest, NextResponse } from "next/server";
import { applyNoStoreHeaders, readSession } from "@/app/lib/session";
import { db, ECOCANJE_RATES } from "@/app/lib/store";
import { sanitizeUserError } from "@/app/lib/friendlyCopy";
import { EcoCanjeMaterial } from "@/app/types/ecobanco";

export async function GET() {
  try {
    const summary = await db.getImpactDashboardSummary();
    return applyNoStoreHeaders(
      NextResponse.json({
        summary,
        rates: ECOCANJE_RATES,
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

    const materialType: EcoCanjeMaterial =
      body.materialType === "hdpe" ||
      body.materialType === "carton" ||
      body.materialType === "papel"
        ? body.materialType
        : "pet_cristal";

    const result = await db.recordEcoCanjeEvent(session, {
      neighborName: body.neighborName ? String(body.neighborName) : undefined,
      zone: body.zone ? String(body.zone) : undefined,
      materialType,
      weightKg: Number(body.weightKg ?? 0),
      fairName: body.fairName ? String(body.fairName) : undefined,
    });

    if (!result.ok || !result.event) {
      return applyNoStoreHeaders(
        NextResponse.json(
          { error: sanitizeUserError(result.error) },
          { status: 400 }
        )
      );
    }

    const summary = await db.getImpactDashboardSummary();
    return applyNoStoreHeaders(
      NextResponse.json(
        {
          message: `¡Eco-Canje registrado! ${result.event.weightKg} kg reciclados = +${result.event.motesIssued} MOTES no convertibles y ${result.event.co2AvoidedKg} kg CO₂ evitados.`,
          event: result.event,
          buyer: result.buyer,
          summary,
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
