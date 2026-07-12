"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { useSession } from "next-auth/react";

interface Vehicle {
  id: string;
  registrationNo: string;
  name: string;
  type: string;
  maxLoadCapacity: number;
  odometer: number;
  acquisitionCost: number;
  status: string;
  region: string;
  _count?: { trips: number; maintenanceLogs: number };
}

const statusColors: Record<string, "success" | "info" | "warning" | "destructive"> = {
  Available: "success",
  "On Trip": "info",
  "In Shop": "warning",
  Retired: "destructive",
};

export default function VehiclesPage() {
  const { data: session } = useSession();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formError, setFormError] = useState("");

  const role = (session?.user as any)?.role;
  const canWrite = role === "FLEET_MANAGER" || role === "DRIVER";

  useEffect(() => {
    fetchVehicles();
  }, [search, statusFilter, typeFilter]);

  const fetchVehicles = async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    if (typeFilter) params.set("type", typeFilter);

    const res = await fetch(`/api/vehicles?${params}`);
    const data = await res.json();
    setVehicles(data);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    const form = new FormData(e.currentTarget);
    const body = {
      registrationNo: form.get("registrationNo") as string,
      name: form.get("name") as string,
      type: form.get("type") as string,
      maxLoadCapacity: Number(form.get("maxLoadCapacity")),
      odometer: Number(form.get("odometer") || 0),
      acquisitionCost: Number(form.get("acquisitionCost") || 0),
      status: form.get("status") as string || "Available",
      region: form.get("region") as string || "Default",
    };

    const url = editingVehicle ? `/api/vehicles/${editingVehicle.id}` : "/api/vehicles";
    const method = editingVehicle ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setFormError(data.error || "Something went wrong");
      return;
    }

    setShowForm(false);
    setEditingVehicle(null);
    fetchVehicles();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this vehicle?")) return;
    const res = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    if (res.ok) {
      fetchVehicles();
    } else {
      const data = await res.json();
      alert(data.error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Vehicles</h1>
          <p className="text-muted-foreground">Manage your fleet vehicles</p>
        </div>
        {canWrite && (
          <Button onClick={() => { setEditingVehicle(null); setShowForm(true); setFormError(""); }}>
            <Plus className="h-4 w-4 mr-2" /> Add Vehicle
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search vehicles..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="On Trip">On Trip</option>
          <option value="In Shop">In Shop</option>
          <option value="Retired">Retired</option>
        </Select>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          <option value="Truck">Truck</option>
          <option value="Van">Van</option>
          <option value="Bus">Bus</option>
          <option value="Car">Car</option>
        </Select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : vehicles.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <p className="text-muted-foreground">No vehicles found</p>
            {canWrite && (
              <Button className="mt-4" onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add your first vehicle
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Registration</th>
                <th className="text-left p-3 font-medium">Name</th>
                <th className="text-left p-3 font-medium">Type</th>
                <th className="text-left p-3 font-medium">Capacity</th>
                <th className="text-left p-3 font-medium">Odometer</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium">Region</th>
                {canWrite && <th className="text-left p-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id} className="border-t hover:bg-muted/30">
                  <td className="p-3 font-mono">{vehicle.registrationNo}</td>
                  <td className="p-3">{vehicle.name}</td>
                  <td className="p-3">{vehicle.type}</td>
                  <td className="p-3">{vehicle.maxLoadCapacity.toLocaleString()} kg</td>
                  <td className="p-3">{vehicle.odometer.toLocaleString()} km</td>
                  <td className="p-3">
                    <Badge variant={statusColors[vehicle.status] || "secondary"}>
                      {vehicle.status}
                    </Badge>
                  </td>
                  <td className="p-3">{vehicle.region}</td>
                  {canWrite && (
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { setEditingVehicle(vehicle); setShowForm(true); setFormError(""); }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(vehicle.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingVehicle ? "Edit Vehicle" : "Add Vehicle"}</DialogTitle>
            <DialogDescription>
              {editingVehicle ? "Update vehicle details" : "Register a new vehicle"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="registrationNo">Registration No</Label>
                <Input
                  id="registrationNo"
                  name="registrationNo"
                  defaultValue={editingVehicle?.registrationNo}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="name">Vehicle Name</Label>
                <Input id="name" name="name" defaultValue={editingVehicle?.name} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="type">Type</Label>
                <Select id="type" name="type" defaultValue={editingVehicle?.type || "Van"}>
                  <option value="Truck">Truck</option>
                  <option value="Van">Van</option>
                  <option value="Bus">Bus</option>
                  <option value="Car">Car</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="maxLoadCapacity">Max Load (kg)</Label>
                <Input
                  id="maxLoadCapacity"
                  name="maxLoadCapacity"
                  type="number"
                  defaultValue={editingVehicle?.maxLoadCapacity}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="odometer">Odometer (km)</Label>
                <Input
                  id="odometer"
                  name="odometer"
                  type="number"
                  defaultValue={editingVehicle?.odometer || 0}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="acquisitionCost">Acquisition Cost ($)</Label>
                <Input
                  id="acquisitionCost"
                  name="acquisitionCost"
                  type="number"
                  defaultValue={editingVehicle?.acquisitionCost || 0}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={editingVehicle?.status || "Available"}>
                  <option value="Available">Available</option>
                  <option value="On Trip">On Trip</option>
                  <option value="In Shop">In Shop</option>
                  <option value="Retired">Retired</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="region">Region</Label>
                <Input id="region" name="region" defaultValue={editingVehicle?.region || "Default"} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">{editingVehicle ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
