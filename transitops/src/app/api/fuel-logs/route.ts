import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fuelLogSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const vehicleId = searchParams.get("vehicleId");

  const where: any = {};
  if (vehicleId) where.vehicleId = vehicleId;

  const logs = await prisma.fuelLog.findMany({
    where,
    orderBy: { date: "desc" },
    include: {
      vehicle: { select: { id: true, registrationNo: true, name: true } },
      trip: { select: { id: true, source: true, destination: true } },
    },
  });

  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = fuelLogSchema.parse(body);

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: validated.vehicleId },
    });

    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    const log = await prisma.fuelLog.create({
      data: {
        ...validated,
        date: new Date(validated.date),
        tripId: validated.tripId || null,
      },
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
