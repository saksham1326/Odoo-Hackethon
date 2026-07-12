"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Play, CheckCircle, XCircle } from "lucide-react";
import { useSession } from "next-auth/react";
import { formatDate } from "@/lib/utils";

interface Vehicle {
  id: string;
  registrationNo: string;
  name: string;
  maxLoadCapacity: number;
  status: string;
}

interface Driver {
  id: string;
  name: string;
  status: string;
  licenseExpiry: string;
}

interface Trip {
  id: string;
  source: string;
  destination: string;
  cargoWeight: number;
  plannedDistance: number;
  actualDistance: number | null;
  fuelConsumed: number | null;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  vehicle: { id: string; registrationNo: string; name: string };
  driver: { id: string; name: string };
}

const statusColors: Record<string, "success" | "info" | "warning" | "destructive"> = {
  Draft: "warning",
  Dispatched: "info",
  Completed: "success",
  Cancelled: "destructive",
};

export default function TripsPage() {
  const { data: session } = useSession();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showCompleteForm, setShowCompleteForm] = useState(false);
  const [completingTrip, setCompletingTrip] = useState<Trip | null>(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    fetchTrips();
    fetchVehicles();
    fetchDrivers();
  }, [search, statusFilter]);

  const fetchTrips = async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/trips?${params}`);
    const data = await res.json();
    setTrips(data);
    setLoading(false);
  };

  const fetchVehicles = async () => {
    const res = await fetch("/api/vehicles?status=Available");
    const data = await res.json();
    setVehicles(data);
  };

  const fetchDrivers = async () => {
    const res = await fetch("/api/drivers?status=Available");
    const data = await res.json();
    setDrivers(data);
  };

  const handleCreateTrip = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    const form = new FormData(e.currentTarget);
    const body = {
      source: form.get("source") as string,
      destination: form.get("destination") as string,
      cargoWeight: Number(form.get("cargoWeight")),
      plannedDistance: Number(form.get("plannedDistance")),
      vehicleId: form.get("vehicleId") as string,
      driverId: form.get("driverId") as string,
    };

    const res = await fetch("/api/trips", {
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
    fetchTrips();
    fetchVehicles();
    fetchDrivers();
  };

  const handleDispatch = async (tripId: string) => {
    const res = await fetch(`/api/trips/${tripId}/dispatch`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error);
      return;
    }
    fetchTrips();
    fetchVehicles();
    fetchDrivers();
  };

  const handleComplete = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!completingTrip) return;
    setFormError("");

    const form = new FormData(e.currentTarget);
    const body = {
      actualDistance: Number(form.get("actualDistance")),
      fuelConsumed: Number(form.get("fuelConsumed")),
    };

    const res = await fetch(`/api/trips/${completingTrip.id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setFormError(data.error || "Something went wrong");
      return;
    }

    setShowCompleteForm(false);
    setCompletingTrip(null);
    fetchTrips();
    fetchVehicles();
    fetchDrivers();
  };

  const handleCancel = async (tripId: string) => {
    if (!confirm("Are you sure you want to cancel this trip?")) return;
    const res = await fetch(`/api/trips/${tripId}/cancel`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error);
      return;
    }
    fetchTrips();
    fetchVehicles();
    fetchDrivers();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Trips</h1>
          <p className="text-muted-foreground">Manage dispatch and deliveries</p>
        </div>
        <Button onClick={() => { setShowForm(true); setFormError(""); }}>
          <Plus className="h-4 w-4 mr-2" /> Create Trip
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by source or destination..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Dispatched">Dispatched</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : trips.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <p className="text-muted-foreground">No trips found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Route</th>
                <th className="text-left p-3 font-medium">Vehicle</th>
                <th className="text-left p-3 font-medium">Driver</th>
                <th className="text-left p-3 font-medium">Cargo</th>
                <th className="text-left p-3 font-medium">Distance</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium">Date</th>
                <th className="text-left p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => (
                <tr key={trip.id} className="border-t hover:bg-muted/30">
                  <td className="p-3">
                    <div className="font-medium">{trip.source}</div>
                    <div className="text-xs text-muted-foreground">→ {trip.destination}</div>
                  </td>
                  <td className="p-3 font-mono text-xs">{trip.vehicle.registrationNo}</td>
                  <td className="p-3">{trip.driver.name}</td>
                  <td className="p-3">{trip.cargoWeight.toLocaleString()} kg</td>
                  <td className="p-3">
                    {trip.actualDistance
                      ? `${trip.actualDistance} km`
                      : `${trip.plannedDistance} km (planned)`}
                  </td>
                  <td className="p-3">
                    <Badge variant={statusColors[trip.status] || "secondary"}>
                      {trip.status}
                    </Badge>
                  </td>
                  <td className="p-3 text-xs">{formatDate(trip.createdAt)}</td>
                  <td className="p-3">
                    <div className="flex gap-1">
                      {trip.status === "Draft" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-600"
                          onClick={() => handleDispatch(trip.id)}
                          title="Dispatch"
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      {trip.status === "Dispatched" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600"
                          onClick={() => { setCompletingTrip(trip); setShowCompleteForm(true); setFormError(""); }}
                          title="Complete"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                      {(trip.status === "Draft" || trip.status === "Dispatched") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() => handleCancel(trip.id)}
                          title="Cancel"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Trip Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Trip</DialogTitle>
            <DialogDescription>Plan a new trip assignment</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTrip} className="space-y-4">
            {formError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="source">Source</Label>
                <Input id="source" name="source" placeholder="City/Location" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="destination">Destination</Label>
                <Input id="destination" name="destination" placeholder="City/Location" required />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="vehicleId">Vehicle</Label>
              <Select id="vehicleId" name="vehicleId" required>
                <option value="">Select Vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registrationNo} - {v.name} (Max: {v.maxLoadCapacity} kg)
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="driverId">Driver</Label>
              <Select id="driverId" name="driverId" required>
                <option value="">Select Driver</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cargoWeight">Cargo Weight (kg)</Label>
                <Input id="cargoWeight" name="cargoWeight" type="number" min="1" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="plannedDistance">Distance (km)</Label>
                <Input id="plannedDistance" name="plannedDistance" type="number" min="1" required />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create Trip</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Complete Trip Dialog */}
      <Dialog open={showCompleteForm} onOpenChange={setShowCompleteForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Complete Trip</DialogTitle>
            <DialogDescription>
              {completingTrip && `${completingTrip.source} → ${completingTrip.destination}`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleComplete} className="space-y-4">
            {formError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md">
                {formError}
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="actualDistance">Actual Distance (km)</Label>
              <Input
                id="actualDistance"
                name="actualDistance"
                type="number"
                min="1"
                defaultValue={completingTrip?.plannedDistance}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fuelConsumed">Fuel Consumed (liters)</Label>
              <Input id="fuelConsumed" name="fuelConsumed" type="number" min="0.1" step="0.1" required />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCompleteForm(false)}>Cancel</Button>
              <Button type="submit">Mark Complete</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
