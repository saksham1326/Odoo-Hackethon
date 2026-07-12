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
  const vehicleType = searchParams.get("vehicleType");
  const region = searchParams.get("region");

  const vehicleWhere: any = {};
  if (vehicleType) vehicleWhere.type = vehicleType;
  if (region) vehicleWhere.region = region;

  // Vehicle KPIs
  const vehicles = await prisma.vehicle.findMany({ where: vehicleWhere });
  const totalVehicles = vehicles.length;
  const activeVehicles = vehicles.filter((v) => v.status === "On Trip").length;
  const availableVehicles = vehicles.filter((v) => v.status === "Available").length;
  const inMaintenance = vehicles.filter((v) => v.status === "In Shop").length;
  const retiredVehicles = vehicles.filter((v) => v.status === "Retired").length;

  // Trip KPIs
  const trips = await prisma.trip.findMany();
  const activeTrips = trips.filter((t) => t.status === "Dispatched").length;
  const pendingTrips = trips.filter((t) => t.status === "Draft").length;
  const completedTrips = trips.filter((t) => t.status === "Completed").length;

  // Driver KPIs
  const drivers = await prisma.driver.findMany();
  const driversOnDuty = drivers.filter((d) => d.status === "On Trip").length;
  const availableDrivers = drivers.filter((d) => d.status === "Available").length;

  // Fleet utilization
  const operationalVehicles = totalVehicles - retiredVehicles;
  const fleetUtilization = operationalVehicles > 0
    ? ((activeVehicles / operationalVehicles) * 100)
    : 0;

  // Financial metrics
  const fuelLogs = await prisma.fuelLog.findMany();
  const totalFuelCost = fuelLogs.reduce((sum, log) => sum + log.cost, 0);
  const totalFuelLiters = fuelLogs.reduce((sum, log) => sum + log.liters, 0);

  const maintenanceLogs = await prisma.maintenanceLog.findMany();
  const totalMaintenanceCost = maintenanceLogs.reduce((sum, log) => sum + log.cost, 0);

  const expenses = await prisma.expense.findMany();
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  // Fuel efficiency (total distance / total fuel)
  const completedTripsData = trips.filter((t) => t.status === "Completed" && t.fuelConsumed && t.actualDistance);
  const totalDistance = completedTripsData.reduce((sum, t) => sum + (t.actualDistance || 0), 0);
  const totalFuel = completedTripsData.reduce((sum, t) => sum + (t.fuelConsumed || 0), 0);
  const fuelEfficiency = totalFuel > 0 ? totalDistance / totalFuel : 0;

  // Vehicle-wise costs for chart
  const vehicleCosts = await Promise.all(
    vehicles.slice(0, 6).map(async (v) => {
      const vFuel = await prisma.fuelLog.aggregate({
        where: { vehicleId: v.id },
        _sum: { cost: true },
      });
      const vMaint = await prisma.maintenanceLog.aggregate({
        where: { vehicleId: v.id },
        _sum: { cost: true },
      });
      return {
        vehicle: v.registrationNo,
        fuel: vFuel._sum.cost || 0,
        maintenance: vMaint._sum.cost || 0,
        total: (vFuel._sum.cost || 0) + (vMaint._sum.cost || 0),
      };
    })
  );

  // Trip status distribution for chart
  const tripStatusDistribution = [
    { name: "Draft", value: pendingTrips, fill: "#fbbf24" },
    { name: "Dispatched", value: activeTrips, fill: "#3b82f6" },
    { name: "Completed", value: completedTrips, fill: "#22c55e" },
    { name: "Cancelled", value: trips.filter((t) => t.status === "Cancelled").length, fill: "#ef4444" },
  ];

  // Vehicle status distribution
  const vehicleStatusDistribution = [
    { name: "Available", value: availableVehicles, fill: "#22c55e" },
    { name: "On Trip", value: activeVehicles, fill: "#3b82f6" },
    { name: "In Shop", value: inMaintenance, fill: "#f97316" },
    { name: "Retired", value: retiredVehicles, fill: "#6b7280" },
  ];

  return NextResponse.json({
    kpis: {
      totalVehicles,
      activeVehicles,
      availableVehicles,
      inMaintenance,
      activeTrips,
      pendingTrips,
      completedTrips,
      driversOnDuty,
      availableDrivers,
      fleetUtilization: Math.round(fleetUtilization * 10) / 10,
      totalFuelCost,
      totalMaintenanceCost,
      totalExpenses,
      fuelEfficiency: Math.round(fuelEfficiency * 100) / 100,
    },
    charts: {
      vehicleCosts,
      tripStatusDistribution,
      vehicleStatusDistribution,
    },
  });
}
