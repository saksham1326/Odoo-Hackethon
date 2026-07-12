import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { driverSchema } from "@/lib/validations";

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
      { name: { contains: search } },
      { licenseNumber: { contains: search } },
    ];
  }

  const drivers = await prisma.driver.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { trips: true } },
    },
  });

  return NextResponse.json(drivers);
}

export async function POST(req: NextRequest) {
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
    const validated = driverSchema.parse(body);

    // Check unique license number
    const existing = await prisma.driver.findUnique({
      where: { licenseNumber: validated.licenseNumber },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Driver with this license number already exists" },
        { status: 400 }
      );
    }

    const driver = await prisma.driver.create({
      data: {
        ...validated,
        licenseExpiry: new Date(validated.licenseExpiry),
      },
    });
    return NextResponse.json(driver, { status: 201 });
  } catch (error: any) {
    if (error.errors) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
