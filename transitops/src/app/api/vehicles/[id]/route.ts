import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { vehicleSchema } from "@/lib/validations";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.id },
    include: {
      trips: { orderBy: { createdAt: "desc" }, take: 10 },
      maintenanceLogs: { orderBy: { createdAt: "desc" }, take: 10 },
      fuelLogs: { orderBy: { date: "desc" }, take: 10 },
      expenses: { orderBy: { date: "desc" }, take: 10 },
    },
  });

  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }

  return NextResponse.json(vehicle);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as any).role;
  if (role !== "FLEET_MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = vehicleSchema.partial().parse(body);

    // Check unique registration if being changed
    if (validated.registrationNo) {
      const existing = await prisma.vehicle.findFirst({
        where: {
          registrationNo: validated.registrationNo,
          NOT: { id: params.id },
        },
      });
      if (existing) {
        return NextResponse.json(
          { error: "Registration number already in use" },
          { status: 400 }
        );
      }
    }

    const vehicle = await prisma.vehicle.update({
      where: { id: params.id },
      data: validated,
    });

    return NextResponse.json(vehicle);
  } catch (error: any) {
    if (error.errors) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as any).role;
  if (role !== "FLEET_MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Check if vehicle has active trips
  const activeTrips = await prisma.trip.findFirst({
    where: { vehicleId: params.id, status: { in: ["Draft", "Dispatched"] } },
  });

  if (activeTrips) {
    return NextResponse.json(
      { error: "Cannot delete vehicle with active trips" },
      { status: 400 }
    );
  }

  await prisma.vehicle.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
