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
    include: { vehicle: true, driver: true },
  });

  if (!trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  if (trip.status !== "Draft") {
    return NextResponse.json(
      { error: "Only draft trips can be dispatched" },
      { status: 400 }
    );
  }

  // Re-validate vehicle status
  if (trip.vehicle.status !== "Available") {
    return NextResponse.json(
      { error: `Vehicle is ${trip.vehicle.status} and cannot be dispatched` },
      { status: 400 }
    );
  }

  // Re-validate driver status
  if (trip.driver.status !== "Available") {
    return NextResponse.json(
      { error: `Driver is ${trip.driver.status} and cannot be dispatched` },
      { status: 400 }
    );
  }

  // Check license expiry
  if (new Date(trip.driver.licenseExpiry) < new Date()) {
    return NextResponse.json(
      { error: "Driver's license has expired" },
      { status: 400 }
    );
  }

  // Business Rule: Dispatching sets both vehicle and driver to On Trip
  await prisma.$transaction([
    prisma.trip.update({
      where: { id: params.id },
      data: { status: "Dispatched", startedAt: new Date() },
    }),
    prisma.vehicle.update({
      where: { id: trip.vehicleId },
      data: { status: "On Trip" },
    }),
    prisma.driver.update({
      where: { id: trip.driverId },
      data: { status: "On Trip" },
    }),
  ]);

  return NextResponse.json({ success: true, message: "Trip dispatched successfully" });
}
