import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { vehicleSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");
  const region = searchParams.get("region");
  const search = searchParams.get("search");

  const where: any = {};
  if (status) where.status = status;
  if (type) where.type = type;
  if (region) where.region = region;
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { registrationNo: { contains: search } },
    ];
  }

  const vehicles = await prisma.vehicle.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { trips: true, maintenanceLogs: true } },
    },
  });

  return NextResponse.json(vehicles);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as any).role;
  if (role !== "FLEET_MANAGER" && role !== "DRIVER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = vehicleSchema.parse(body);

    // Check unique registration number
    const existing = await prisma.vehicle.findUnique({
      where: { registrationNo: validated.registrationNo },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Vehicle with this registration number already exists" },
        { status: 400 }
      );
    }

    const vehicle = await prisma.vehicle.create({ data: validated });
    return NextResponse.json(vehicle, { status: 201 });
  } catch (error: any) {
    if (error.errors) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
