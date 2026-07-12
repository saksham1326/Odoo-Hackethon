import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "vehicles";

  let data: any[] = [];
  let headers: string[] = [];

  switch (type) {
    case "vehicles": {
      const vehicles = await prisma.vehicle.findMany();
      headers = ["Registration No", "Name", "Type", "Max Load (kg)", "Odometer", "Status", "Region"];
      data = vehicles.map((v) => [
        v.registrationNo, v.name, v.type, v.maxLoadCapacity, v.odometer, v.status, v.region,
      ]);
      break;
    }
    case "drivers": {
      const drivers = await prisma.driver.findMany();
      headers = ["Name", "License No", "Category", "License Expiry", "Contact", "Safety Score", "Status"];
      data = drivers.map((d) => [
        d.name, d.licenseNumber, d.licenseCategory,
        new Date(d.licenseExpiry).toISOString().split("T")[0],
        d.contactNumber, d.safetyScore, d.status,
      ]);
      break;
    }
    case "trips": {
      const trips = await prisma.trip.findMany({
        include: { vehicle: true, driver: true },
      });
      headers = ["Source", "Destination", "Vehicle", "Driver", "Cargo (kg)", "Distance", "Status", "Date"];
      data = trips.map((t) => [
        t.source, t.destination, t.vehicle.registrationNo, t.driver.name,
        t.cargoWeight, t.actualDistance || t.plannedDistance, t.status,
        new Date(t.createdAt).toISOString().split("T")[0],
      ]);
      break;
    }
    case "expenses": {
      const expenses = await prisma.expense.findMany({
        include: { vehicle: true },
      });
      headers = ["Date", "Vehicle", "Category", "Description", "Amount"];
      data = expenses.map((e) => [
        new Date(e.date).toISOString().split("T")[0],
        e.vehicle.registrationNo, e.category, e.description || "", e.amount,
      ]);
      break;
    }
    case "fuel": {
      const fuelLogs = await prisma.fuelLog.findMany({
        include: { vehicle: true },
      });
      headers = ["Date", "Vehicle", "Liters", "Cost", "Odometer"];
      data = fuelLogs.map((f) => [
        new Date(f.date).toISOString().split("T")[0],
        f.vehicle.registrationNo, f.liters, f.cost, f.odometer || "",
      ]);
      break;
    }
  }

  // Generate CSV
  const csvRows = [headers.join(",")];
  for (const row of data) {
    csvRows.push(row.map((cell: any) => `"${String(cell).replace(/"/g, '""')}"`).join(","));
  }
  const csv = csvRows.join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${type}-export.csv"`,
    },
  });
}
