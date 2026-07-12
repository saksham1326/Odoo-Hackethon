import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tripSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search");

  const where: any = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { source: { contains: search } },
      { destination: { contains: search } },
    ];
  }

  const trips = await prisma.trip.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      vehicle: { select: { id: true, registrationNo: true, name: true } },
      driver: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(trips);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = tripSchema.parse(body);

    // Business Rule: Check vehicle availability
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: validated.vehicleId },
    });

    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    // Business Rule: Retired or In Shop vehicles cannot be dispatched
    if (vehicle.status === "Retired" || vehicle.status === "In Shop") {
      return NextResponse.json(
        { error: `Vehicle is ${vehicle.status} and cannot be assigned to trips` },
        { status: 400 }
      );
    }

    // Business Rule: Vehicle already on trip cannot be assigned
    if (vehicle.status === "On Trip") {
      return NextResponse.json(
        { error: "Vehicle is already on a trip" },
        { status: 400 }
      );
    }

    // Business Rule: Cargo weight cannot exceed max capacity
    if (validated.cargoWeight > vehicle.maxLoadCapacity) {
      return NextResponse.json(
        { error: `Cargo weight (${validated.cargoWeight} kg) exceeds vehicle capacity (${vehicle.maxLoadCapacity} kg)` },
        { status: 400 }
      );
    }

    // Business Rule: Check driver availability
    const driver = await prisma.driver.findUnique({
      where: { id: validated.driverId },
    });

    if (!driver) {
      return NextResponse.json({ error: "Driver not found" }, { status: 404 });
    }

    // Business Rule: Suspended drivers cannot be assigned
    if (driver.status === "Suspended") {
      return NextResponse.json(
        { error: "Driver is suspended and cannot be assigned to trips" },
        { status: 400 }
      );
    }

    // Business Rule: Drivers on trip cannot be assigned
    if (driver.status === "On Trip") {
      return NextResponse.json(
        { error: "Driver is already on a trip" },
        { status: 400 }
      );
    }

    // Business Rule: Expired license drivers cannot be assigned
    if (new Date(driver.licenseExpiry) < new Date()) {
      return NextResponse.json(
        { error: "Driver's license has expired" },
        { status: 400 }
      );
    }

    const trip = await prisma.trip.create({
      data: validated,
      include: {
        vehicle: { select: { id: true, registrationNo: true, name: true } },
        driver: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(trip, { status: 201 });
  } catch (error: any) {
    if (error.errors) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
