"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Truck, Users, Route, Wrench, TrendingUp, Fuel, DollarSign, Activity,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

interface DashboardData {
  kpis: {
    totalVehicles: number;
    activeVehicles: number;
    availableVehicles: number;
    inMaintenance: number;
    activeTrips: number;
    pendingTrips: number;
    completedTrips: number;
    driversOnDuty: number;
    availableDrivers: number;
    fleetUtilization: number;
    totalFuelCost: number;
    totalMaintenanceCost: number;
    totalExpenses: number;
    fuelEfficiency: number;
  };
  charts: {
    vehicleCosts: Array<{ vehicle: string; fuel: number; maintenance: number; total: number }>;
    tripStatusDistribution: Array<{ name: string; value: number; fill: string }>;
    vehicleStatusDistribution: Array<{ name: string; value: number; fill: string }>;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [vehicleType, setVehicleType] = useState("");
  const [region, setRegion] = useState("");

  useEffect(() => {
    fetchDashboard();
  }, [vehicleType, region]);

  const fetchDashboard = async () => {
    const params = new URLSearchParams();
    if (vehicleType) params.set("vehicleType", vehicleType);
    if (region) params.set("region", region);

    const res = await fetch(`/api/dashboard?${params}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const kpiCards = [
    { title: "Total Vehicles", value: data.kpis.totalVehicles, icon: Truck, color: "text-blue-600" },
    { title: "Available Vehicles", value: data.kpis.availableVehicles, icon: Truck, color: "text-green-600" },
    { title: "In Maintenance", value: data.kpis.inMaintenance, icon: Wrench, color: "text-orange-600" },
    { title: "Active Trips", value: data.kpis.activeTrips, icon: Route, color: "text-purple-600" },
    { title: "Pending Trips", value: data.kpis.pendingTrips, icon: Route, color: "text-yellow-600" },
    { title: "Drivers On Duty", value: data.kpis.driversOnDuty, icon: Users, color: "text-indigo-600" },
    { title: "Fleet Utilization", value: `${data.kpis.fleetUtilization}%`, icon: TrendingUp, color: "text-emerald-600" },
    { title: "Fuel Efficiency", value: `${data.kpis.fuelEfficiency} km/L`, icon: Fuel, color: "text-teal-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Fleet operations overview</p>
        </div>
        <div className="flex gap-2">
          <Select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
            <option value="">All Types</option>
            <option value="Truck">Truck</option>
            <option value="Van">Van</option>
            <option value="Bus">Bus</option>
            <option value="Car">Car</option>
          </Select>
          <Select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">All Regions</option>
            <option value="North">North</option>
            <option value="South">South</option>
            <option value="East">East</option>
            <option value="West">West</option>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.title}</p>
                  <p className="text-2xl font-bold mt-1">{kpi.value}</p>
                </div>
                <kpi.icon className={`h-8 w-8 ${kpi.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Fuel className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Fuel Cost</p>
                <p className="text-xl font-bold">${data.kpis.totalFuelCost.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Wrench className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Maintenance Cost</p>
                <p className="text-xl font-bold">${data.kpis.totalMaintenanceCost.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Expenses</p>
                <p className="text-xl font-bold">${data.kpis.totalExpenses.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cost by Vehicle</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.charts.vehicleCosts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="vehicle" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="fuel" fill="#3b82f6" name="Fuel" />
                <Bar dataKey="maintenance" fill="#f97316" name="Maintenance" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Trip Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.charts.tripStatusDistribution.filter((d) => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {data.charts.tripStatusDistribution.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Vehicle Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 justify-center">
              {data.charts.vehicleStatusDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: item.fill }} />
                  <span className="text-sm">
                    {item.name}: <strong>{item.value}</strong>
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
