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

  const maintenance = await prisma.maintenanceLog.findUnique({
    where: { id: params.id },
    include: { vehicle: true },
  });

  if (!maintenance) {
    return NextResponse.json({ error: "Maintenance record not found" }, { status: 404 });
  }

  if (maintenance.status === "Completed") {
    return NextResponse.json(
      { error: "Maintenance is already completed" },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const cost = body.cost || maintenance.cost;

  // Business Rule: Closing maintenance restores vehicle to Available (unless retired)
  const newVehicleStatus = maintenance.vehicle.status === "Retired" ? "Retired" : "Available";

  // Check if there are other active maintenance logs for this vehicle
  const otherActiveMaintenance = await prisma.maintenanceLog.findFirst({
    where: {
      vehicleId: maintenance.vehicleId,
      status: "Active",
      NOT: { id: params.id },
    },
  });

  await prisma.$transaction([
    prisma.maintenanceLog.update({
      where: { id: params.id },
      data: { status: "Completed", endDate: new Date(), cost },
    }),
    // Only restore vehicle if no other active maintenance
    ...(!otherActiveMaintenance
      ? [
          prisma.vehicle.update({
            where: { id: maintenance.vehicleId },
            data: { status: newVehicleStatus },
          }),
        ]
      : []),
  ]);

  return NextResponse.json({ success: true, message: "Maintenance completed" });
}
