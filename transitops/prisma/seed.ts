import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.expense.deleteMany();
  await prisma.fuelLog.deleteMany();
  await prisma.maintenanceLog.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  const hashedPassword = await bcrypt.hash("password123", 10);

  await prisma.user.createMany({
    data: [
      { email: "fleet@transitops.com", password: hashedPassword, name: "Sarah Johnson", role: "FLEET_MANAGER" },
      { email: "driver@transitops.com", password: hashedPassword, name: "Mike Chen", role: "DRIVER" },
      { email: "safety@transitops.com", password: hashedPassword, name: "Lisa Park", role: "SAFETY_OFFICER" },
      { email: "finance@transitops.com", password: hashedPassword, name: "Tom Williams", role: "FINANCIAL_ANALYST" },
    ],
  });

  // Create Vehicles
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: { registrationNo: "TRK-001", name: "Volvo FH16", type: "Truck", maxLoadCapacity: 25000, odometer: 125000, acquisitionCost: 150000, status: "Available", region: "North" },
    }),
    prisma.vehicle.create({
      data: { registrationNo: "VAN-002", name: "Mercedes Sprinter", type: "Van", maxLoadCapacity: 3500, odometer: 45000, acquisitionCost: 45000, status: "Available", region: "East" },
    }),
    prisma.vehicle.create({
      data: { registrationNo: "TRK-003", name: "Scania R500", type: "Truck", maxLoadCapacity: 20000, odometer: 89000, acquisitionCost: 130000, status: "On Trip", region: "South" },
    }),
    prisma.vehicle.create({
      data: { registrationNo: "VAN-004", name: "Ford Transit", type: "Van", maxLoadCapacity: 2000, odometer: 67000, acquisitionCost: 35000, status: "In Shop", region: "West" },
    }),
    prisma.vehicle.create({
      data: { registrationNo: "BUS-005", name: "Volvo 9700", type: "Bus", maxLoadCapacity: 5000, odometer: 200000, acquisitionCost: 250000, status: "Available", region: "North" },
    }),
    prisma.vehicle.create({
      data: { registrationNo: "VAN-006", name: "Iveco Daily", type: "Van", maxLoadCapacity: 3000, odometer: 32000, acquisitionCost: 40000, status: "Retired", region: "East" },
    }),
  ]);

  // Create Drivers
  const drivers = await Promise.all([
    prisma.driver.create({
      data: { name: "Alex Thompson", licenseNumber: "DL-001-2024", licenseCategory: "C", licenseExpiry: new Date("2026-12-31"), contactNumber: "+1-555-0101", safetyScore: 95, status: "Available" },
    }),
    prisma.driver.create({
      data: { name: "Maria Garcia", licenseNumber: "DL-002-2024", licenseCategory: "D", licenseExpiry: new Date("2025-06-15"), contactNumber: "+1-555-0102", safetyScore: 88, status: "Available" },
    }),
    prisma.driver.create({
      data: { name: "James Wilson", licenseNumber: "DL-003-2024", licenseCategory: "C", licenseExpiry: new Date("2027-03-20"), contactNumber: "+1-555-0103", safetyScore: 92, status: "On Trip" },
    }),
    prisma.driver.create({
      data: { name: "Emma Davis", licenseNumber: "DL-004-2024", licenseCategory: "B", licenseExpiry: new Date("2024-01-15"), contactNumber: "+1-555-0104", safetyScore: 75, status: "Off Duty" },
    }),
    prisma.driver.create({
      data: { name: "Robert Brown", licenseNumber: "DL-005-2024", licenseCategory: "E", licenseExpiry: new Date("2026-09-30"), contactNumber: "+1-555-0105", safetyScore: 45, status: "Suspended" },
    }),
  ]);

  // Create Trips
  const trip1 = await prisma.trip.create({
    data: {
      source: "New York", destination: "Boston", cargoWeight: 18000, plannedDistance: 350,
      actualDistance: 365, fuelConsumed: 120, status: "Completed",
      startedAt: new Date("2026-07-01"), completedAt: new Date("2026-07-01"),
      vehicleId: vehicles[0].id, driverId: drivers[0].id,
    },
  });

  const trip2 = await prisma.trip.create({
    data: {
      source: "Chicago", destination: "Detroit", cargoWeight: 15000, plannedDistance: 450,
      status: "Dispatched", startedAt: new Date("2026-07-10"),
      vehicleId: vehicles[2].id, driverId: drivers[2].id,
    },
  });

  await prisma.trip.create({
    data: {
      source: "Los Angeles", destination: "San Francisco", cargoWeight: 2500, plannedDistance: 600,
      status: "Draft",
      vehicleId: vehicles[1].id, driverId: drivers[1].id,
    },
  });

  // Maintenance Log
  await prisma.maintenanceLog.create({
    data: {
      type: "Brake Service", description: "Front brake pad replacement",
      cost: 800, status: "Active", startDate: new Date("2026-07-08"),
      vehicleId: vehicles[3].id,
    },
  });

  await prisma.maintenanceLog.create({
    data: {
      type: "Oil Change", description: "Routine oil change",
      cost: 150, status: "Completed", startDate: new Date("2026-06-15"), endDate: new Date("2026-06-16"),
      vehicleId: vehicles[0].id,
    },
  });

  // Fuel Logs
  await prisma.fuelLog.create({
    data: { liters: 120, cost: 210, date: new Date("2026-07-01"), odometer: 125365, vehicleId: vehicles[0].id, tripId: trip1.id },
  });

  await prisma.fuelLog.create({
    data: { liters: 80, cost: 140, date: new Date("2026-07-10"), odometer: 89200, vehicleId: vehicles[2].id, tripId: trip2.id },
  });

  await prisma.fuelLog.create({
    data: { liters: 45, cost: 78, date: new Date("2026-07-05"), odometer: 45200, vehicleId: vehicles[1].id },
  });

  // Expenses
  await prisma.expense.create({
    data: { category: "Tolls", description: "Highway tolls NY-Boston", amount: 45, date: new Date("2026-07-01"), vehicleId: vehicles[0].id, tripId: trip1.id },
  });

  await prisma.expense.create({
    data: { category: "Maintenance", description: "Brake service", amount: 800, date: new Date("2026-07-08"), vehicleId: vehicles[3].id },
  });

  await prisma.expense.create({
    data: { category: "Insurance", description: "Monthly fleet insurance", amount: 2500, date: new Date("2026-07-01"), vehicleId: vehicles[0].id },
  });

  console.log("Seed completed successfully!");
  console.log("Login credentials:");
  console.log("  Fleet Manager: fleet@transitops.com / password123");
  console.log("  Driver: driver@transitops.com / password123");
  console.log("  Safety Officer: safety@transitops.com / password123");
  console.log("  Financial Analyst: finance@transitops.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
