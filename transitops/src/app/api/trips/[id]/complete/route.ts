import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tripCompleteSchema } from "@/lib/validations";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const trip = await prisma.trip.findUnique({
    where: { id: params.id },
  });

  if (!trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  if (trip.status !== "Dispatched") {
    return NextResponse.json(
      { error: "Only dispatched trips can be completed" },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const validated = tripCompleteSchema.parse(body);

    // Business Rule: Completing a trip sets vehicle and driver back to Available
    await prisma.$transaction([
      prisma.trip.update({
        where: { id: params.id },
        data: {
          status: "Completed",
          actualDistance: validated.actualDistance,
          fuelConsumed: validated.fuelConsumed,
          completedAt: new Date(),
        },
      }),
      prisma.vehicle.update({
        where: { id: trip.vehicleId },
        data: {
          status: "Available",
          odometer: { increment: validated.actualDistance },
        },
      }),
      prisma.driver.update({
        where: { id: trip.driverId },
        data: { status: "Available" },
      }),
    ]);

    return NextResponse.json({ success: true, message: "Trip completed successfully" });
  } catch (error: any) {
    if (error.errors) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
