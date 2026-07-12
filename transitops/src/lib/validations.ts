import { z } from "zod";

export const vehicleSchema = z.object({
  registrationNo: z.string().min(1, "Registration number is required"),
  name: z.string().min(1, "Vehicle name is required"),
  type: z.enum(["Truck", "Van", "Bus", "Car"]),
  maxLoadCapacity: z.number().positive("Capacity must be positive"),
  odometer: z.number().min(0).default(0),
  acquisitionCost: z.number().min(0).default(0),
  status: z.enum(["Available", "On Trip", "In Shop", "Retired"]).default("Available"),
  region: z.string().default("Default"),
});

export const driverSchema = z.object({
  name: z.string().min(1, "Name is required"),
  licenseNumber: z.string().min(1, "License number is required"),
  licenseCategory: z.enum(["A", "B", "C", "D", "E"]),
  licenseExpiry: z.string().min(1, "License expiry is required"),
  contactNumber: z.string().min(1, "Contact number is required"),
  safetyScore: z.number().min(0).max(100).default(100),
  status: z.enum(["Available", "On Trip", "Off Duty", "Suspended"]).default("Available"),
});

export const tripSchema = z.object({
  source: z.string().min(1, "Source is required"),
  destination: z.string().min(1, "Destination is required"),
  cargoWeight: z.number().positive("Cargo weight must be positive"),
  plannedDistance: z.number().positive("Distance must be positive"),
  vehicleId: z.string().min(1, "Vehicle is required"),
  driverId: z.string().min(1, "Driver is required"),
});

export const tripCompleteSchema = z.object({
  actualDistance: z.number().positive("Actual distance must be positive"),
  fuelConsumed: z.number().positive("Fuel consumed must be positive"),
});

export const maintenanceSchema = z.object({
  vehicleId: z.string().min(1, "Vehicle is required"),
  type: z.enum(["Oil Change", "Tire Replacement", "Engine Repair", "Brake Service", "General Service"]),
  description: z.string().optional(),
  cost: z.number().min(0).default(0),
});

export const fuelLogSchema = z.object({
  vehicleId: z.string().min(1, "Vehicle is required"),
  tripId: z.string().optional(),
  liters: z.number().positive("Liters must be positive"),
  cost: z.number().positive("Cost must be positive"),
  date: z.string().min(1, "Date is required"),
  odometer: z.number().min(0).optional(),
});

export const expenseSchema = z.object({
  vehicleId: z.string().min(1, "Vehicle is required"),
  tripId: z.string().optional(),
  category: z.enum(["Fuel", "Maintenance", "Tolls", "Parking", "Insurance", "Other"]),
  description: z.string().optional(),
  amount: z.number().positive("Amount must be positive"),
  date: z.string().min(1, "Date is required"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
