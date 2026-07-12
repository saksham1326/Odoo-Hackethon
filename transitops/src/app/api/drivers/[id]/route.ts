import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { driverSchema } from "@/lib/validations";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const driver = await prisma.driver.findUnique({
    where: { id: params.id },
    include: {
      trips: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!driver) {
    return NextResponse.json({ error: "Driver not found" }, { status: 404 });
  }

  return NextResponse.json(driver);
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
  if (role !== "FLEET_MANAGER" && role !== "SAFETY_OFFICER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = driverSchema.partial().parse(body);

    if (validated.licenseNumber) {
      const existing = await prisma.driver.findFirst({
        where: {
          licenseNumber: validated.licenseNumber,
          NOT: { id: params.id },
        },
      });
      if (existing) {
        return NextResponse.json(
          { error: "License number already in use" },
          { status: 400 }
        );
      }
    }

    const data: any = { ...validated };
    if (validated.licenseExpiry) {
      data.licenseExpiry = new Date(validated.licenseExpiry);
    }

    const driver = await prisma.driver.update({
      where: { id: params.id },
      data,
    });

    return NextResponse.json(driver);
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

  const activeTrips = await prisma.trip.findFirst({
    where: { driverId: params.id, status: { in: ["Draft", "Dispatched"] } },
  });

  if (activeTrips) {
    return NextResponse.json(
      { error: "Cannot delete driver with active trips" },
      { status: 400 }
    );
  }

  await prisma.driver.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
