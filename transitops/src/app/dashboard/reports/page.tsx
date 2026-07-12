"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, BarChart3, TrendingUp, Fuel, DollarSign } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface VehicleReport {
  vehicleId: string;
  registrationNo: string;
  name: string;
  totalFuelCost: number;
  totalFuelLiters: number;
  totalMaintenanceCost: number;
  totalDistance: number;
  tripCount: number;
  acquisitionCost: number;
  fuelEfficiency: number;
  roi: number;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<VehicleReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    // Fetch all data needed for reports
    const [vehiclesRes, fuelRes, maintenanceRes, tripsRes] = await Promise.all([
      fetch("/api/vehicles"),
      fetch("/api/fuel-logs"),
      fetch("/api/maintenance"),
      fetch("/api/trips"),
    ]);

    const vehicles = await vehiclesRes.json();
    const fuelLogs = await fuelRes.json();
    const maintenanceLogs = await maintenanceRes.json();
    const trips = await tripsRes.json();

    // Compute per-vehicle report
    const vehicleReports: VehicleReport[] = vehicles.map((v: any) => {
      const vFuel = fuelLogs.filter((f: any) => f.vehicle?.id === v.id || f.vehicleId === v.id);
      const vMaint = maintenanceLogs.filter((m: any) => m.vehicle?.id === v.id || m.vehicleId === v.id);
      const vTrips = trips.filter((t: any) => (t.vehicle?.id === v.id || t.vehicleId === v.id) && t.status === "Completed");

      const totalFuelCost = vFuel.reduce((s: number, f: any) => s + f.cost, 0);
      const totalFuelLiters = vFuel.reduce((s: number, f: any) => s + f.liters, 0);
      const totalMaintenanceCost = vMaint.reduce((s: number, m: any) => s + m.cost, 0);
      const totalDistance = vTrips.reduce((s: number, t: any) => s + (t.actualDistance || t.plannedDistance), 0);

      const fuelEfficiency = totalFuelLiters > 0 ? totalDistance / totalFuelLiters : 0;
      const revenue = totalDistance * 2; // Simplified revenue estimation: $2/km
      const roi = v.acquisitionCost > 0
        ? ((revenue - (totalMaintenanceCost + totalFuelCost)) / v.acquisitionCost) * 100
        : 0;

      return {
        vehicleId: v.id,
        registrationNo: v.registrationNo,
        name: v.name,
        totalFuelCost,
        totalFuelLiters,
        totalMaintenanceCost,
        totalDistance,
        tripCount: vTrips.length,
        acquisitionCost: v.acquisitionCost,
        fuelEfficiency: Math.round(fuelEfficiency * 100) / 100,
        roi: Math.round(roi * 100) / 100,
      };
    });

    setReports(vehicleReports);
    setLoading(false);
  };

  const handleExport = (type: string) => {
    window.open(`/api/reports/export?type=${type}`, "_blank");
  };

  const totalFuel = reports.reduce((s, r) => s + r.totalFuelCost, 0);
  const totalMaint = reports.reduce((s, r) => s + r.totalMaintenanceCost, 0);
  const totalDist = reports.reduce((s, r) => s + r.totalDistance, 0);
  const avgEfficiency = reports.filter(r => r.fuelEfficiency > 0).reduce((s, r, _, arr) => s + r.fuelEfficiency / arr.length, 0);

  const chartData = reports
    .filter((r) => r.totalFuelCost > 0 || r.totalMaintenanceCost > 0)
    .map((r) => ({
      vehicle: r.registrationNo,
      fuel: r.totalFuelCost,
      maintenance: r.totalMaintenanceCost,
      total: r.totalFuelCost + r.totalMaintenanceCost,
    }));

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">Operational insights and data export</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => handleExport("vehicles")}>
            <Download className="h-4 w-4 mr-2" /> Vehicles CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("drivers")}>
            <Download className="h-4 w-4 mr-2" /> Drivers CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("trips")}>
            <Download className="h-4 w-4 mr-2" /> Trips CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("fuel")}>
            <Download className="h-4 w-4 mr-2" /> Fuel CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("expenses")}>
            <Download className="h-4 w-4 mr-2" /> Expenses CSV
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Fuel className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Fuel Cost</p>
                <p className="text-xl font-bold">{formatCurrency(totalFuel)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Maintenance</p>
                <p className="text-xl font-bold">{formatCurrency(totalMaint)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Distance</p>
                <p className="text-xl font-bold">{totalDist.toLocaleString()} km</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-indigo-600" />
              <div>
                <p className="text-sm text-muted-foreground">Avg Fuel Efficiency</p>
                <p className="text-xl font-bold">{avgEfficiency.toFixed(2)} km/L</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Operational Cost per Vehicle</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="vehicle" />
                <YAxis />
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Legend />
                <Bar dataKey="fuel" fill="#3b82f6" name="Fuel Cost" />
                <Bar dataKey="maintenance" fill="#f97316" name="Maintenance Cost" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Vehicle ROI Table */}
      <Card>
        <CardHeader>
          <CardTitle>Vehicle ROI Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3 font-medium">Vehicle</th>
                  <th className="text-left p-3 font-medium">Trips</th>
                  <th className="text-left p-3 font-medium">Distance</th>
                  <th className="text-left p-3 font-medium">Fuel Cost</th>
                  <th className="text-left p-3 font-medium">Maintenance</th>
                  <th className="text-left p-3 font-medium">Fuel Efficiency</th>
                  <th className="text-left p-3 font-medium">Acquisition</th>
                  <th className="text-left p-3 font-medium">ROI</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.vehicleId} className="border-t hover:bg-muted/30">
                    <td className="p-3">
                      <div className="font-mono text-xs">{r.registrationNo}</div>
                      <div className="text-xs text-muted-foreground">{r.name}</div>
                    </td>
                    <td className="p-3">{r.tripCount}</td>
                    <td className="p-3">{r.totalDistance.toLocaleString()} km</td>
                    <td className="p-3">{formatCurrency(r.totalFuelCost)}</td>
                    <td className="p-3">{formatCurrency(r.totalMaintenanceCost)}</td>
                    <td className="p-3">
                      {r.fuelEfficiency > 0 ? `${r.fuelEfficiency} km/L` : "-"}
                    </td>
                    <td className="p-3">{formatCurrency(r.acquisitionCost)}</td>
                    <td className="p-3">
                      <span className={r.roi >= 0 ? "text-green-600 font-bold" : "text-red-600 font-bold"}>
                        {r.roi}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
