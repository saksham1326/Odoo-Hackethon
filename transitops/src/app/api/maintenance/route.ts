import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maintenanceSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const vehicleId = searchParams.get("vehicleId");

  const where: any = {};
  if (status) where.status = status;
  if (vehicleId) where.vehicleId = vehicleId;

  const logs = await prisma.maintenanceLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      vehicle: { select: { id: true, registrationNo: true, name: true } },
    },
  });

  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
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
    const validated = maintenanceSchema.parse(body);

    // Check vehicle exists
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: validated.vehicleId },
    });

    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    if (vehicle.status === "On Trip") {
      return NextResponse.json(
        { error: "Cannot create maintenance for a vehicle that is on trip" },
        { status: 400 }
      );
    }

    // Business Rule: Creating maintenance automatically sets vehicle to In Shop
    await prisma.$transaction([
      prisma.maintenanceLog.create({ data: validated }),
      prisma.vehicle.update({
        where: { id: validated.vehicleId },
        data: { status: "In Shop" },
      }),
    ]);

    const log = await prisma.maintenanceLog.findFirst({
      where: { vehicleId: validated.vehicleId },
      orderBy: { createdAt: "desc" },
      include: {
        vehicle: { select: { id: true, registrationNo: true, name: true } },
      },
    });

    return NextResponse.json(log, { status: 201 });
  } catch (error: any) {
    if (error.errors) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
