import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

  if (trip.status === "Completed") {
    return NextResponse.json(
      { error: "Completed trips cannot be cancelled" },
      { status: 400 }
    );
  }

  if (trip.status === "Cancelled") {
    return NextResponse.json(
      { error: "Trip is already cancelled" },
      { status: 400 }
    );
  }

  const updates: any[] = [
    prisma.trip.update({
      where: { id: params.id },
      data: { status: "Cancelled" },
    }),
  ];

  // Business Rule: Cancelling a dispatched trip restores vehicle and driver
  if (trip.status === "Dispatched") {
    updates.push(
      prisma.vehicle.update({
        where: { id: trip.vehicleId },
        data: { status: "Available" },
      }),
      prisma.driver.update({
        where: { id: trip.driverId },
        data: { status: "Available" },
      })
    );
  }

  await prisma.$transaction(updates);

  return NextResponse.json({ success: true, message: "Trip cancelled successfully" });
}
