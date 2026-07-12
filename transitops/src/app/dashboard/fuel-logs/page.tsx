"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Plus, Fuel } from "lucide-react";
import { useSession } from "next-auth/react";
import { formatDate, formatCurrency } from "@/lib/utils";

interface Vehicle {
  id: string;
  registrationNo: string;
  name: string;
}

interface FuelLog {
  id: string;
  liters: number;
  cost: number;
  date: string;
  odometer: number | null;
  vehicle: { id: string; registrationNo: string; name: string };
  trip: { id: string; source: string; destination: string } | null;
}

export default function FuelLogsPage() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<FuelLog[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    fetchLogs();
    fetchVehicles();
  }, [vehicleFilter]);

  const fetchLogs = async () => {
    const params = new URLSearchParams();
    if (vehicleFilter) params.set("vehicleId", vehicleFilter);
    const res = await fetch(`/api/fuel-logs?${params}`);
    const data = await res.json();
    setLogs(data);
    setLoading(false);
  };

  const fetchVehicles = async () => {
    const res = await fetch("/api/vehicles");
    const data = await res.json();
    setVehicles(data);
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    const form = new FormData(e.currentTarget);
    const body = {
      vehicleId: form.get("vehicleId") as string,
      liters: Number(form.get("liters")),
      cost: Number(form.get("cost")),
      date: form.get("date") as string,
      odometer: Number(form.get("odometer") || 0) || undefined,
    };

    const res = await fetch("/api/fuel-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setFormError(data.error || "Something went wrong");
      return;
    }

    setShowForm(false);
    fetchLogs();
  };

  const totalLiters = logs.reduce((sum, l) => sum + l.liters, 0);
  const totalCost = logs.reduce((sum, l) => sum + l.cost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Fuel Logs</h1>
          <p className="text-muted-foreground">Track fuel consumption and costs</p>
        </div>
        <Button onClick={() => { setShowForm(true); setFormError(""); }}>
          <Plus className="h-4 w-4 mr-2" /> Add Fuel Log
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Records</p>
            <p className="text-2xl font-bold">{logs.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Liters</p>
            <p className="text-2xl font-bold">{totalLiters.toFixed(1)} L</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Cost</p>
            <p className="text-2xl font-bold">{formatCurrency(totalCost)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)}>
          <option value="">All Vehicles</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>{v.registrationNo} - {v.name}</option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <Fuel className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No fuel logs found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Date</th>
                <th className="text-left p-3 font-medium">Vehicle</th>
                <th className="text-left p-3 font-medium">Liters</th>
                <th className="text-left p-3 font-medium">Cost</th>
                <th className="text-left p-3 font-medium">Rate/L</th>
                <th className="text-left p-3 font-medium">Odometer</th>
                <th className="text-left p-3 font-medium">Trip</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-t hover:bg-muted/30">
                  <td className="p-3">{formatDate(log.date)}</td>
                  <td className="p-3">
                    <div className="font-mono text-xs">{log.vehicle.registrationNo}</div>
                  </td>
                  <td className="p-3">{log.liters} L</td>
                  <td className="p-3 font-medium">{formatCurrency(log.cost)}</td>
                  <td className="p-3 text-muted-foreground">
                    {formatCurrency(log.cost / log.liters)}/L
                  </td>
                  <td className="p-3">{log.odometer ? `${log.odometer.toLocaleString()} km` : "-"}</td>
                  <td className="p-3 text-xs">
                    {log.trip ? `${log.trip.source} → ${log.trip.destination}` : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Fuel Log</DialogTitle>
            <DialogDescription>Record a fuel fill-up</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {formError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md">
                {formError}
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="vehicleId">Vehicle</Label>
              <Select id="vehicleId" name="vehicleId" required>
                <option value="">Select Vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.registrationNo} - {v.name}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="liters">Liters</Label>
                <Input id="liters" name="liters" type="number" min="0.1" step="0.1" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cost">Total Cost ($)</Label>
                <Input id="cost" name="cost" type="number" min="0.01" step="0.01" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="date">Date</Label>
                <Input id="date" name="date" type="date" defaultValue={new Date().toISOString().split("T")[0]} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="odometer">Odometer (km)</Label>
                <Input id="odometer" name="odometer" type="number" min="0" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
