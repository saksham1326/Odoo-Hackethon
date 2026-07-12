"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Plus, CheckCircle, Wrench } from "lucide-react";
import { useSession } from "next-auth/react";
import { formatDate, formatCurrency } from "@/lib/utils";

interface Vehicle {
  id: string;
  registrationNo: string;
  name: string;
  status: string;
}

interface MaintenanceLog {
  id: string;
  type: string;
  description: string | null;
  cost: number;
  status: string;
  startDate: string;
  endDate: string | null;
  vehicle: { id: string; registrationNo: string; name: string };
}

export default function MaintenancePage() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");

  const role = (session?.user as any)?.role;
  const canWrite = role === "FLEET_MANAGER";

  useEffect(() => {
    fetchLogs();
    fetchVehicles();
  }, [statusFilter]);

  const fetchLogs = async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/maintenance?${params}`);
    const data = await res.json();
    setLogs(data);
    setLoading(false);
  };

  const fetchVehicles = async () => {
    const res = await fetch("/api/vehicles");
    const data = await res.json();
    // Filter vehicles that can be maintained (not On Trip)
    setVehicles(data.filter((v: Vehicle) => v.status !== "On Trip"));
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    const form = new FormData(e.currentTarget);
    const body = {
      vehicleId: form.get("vehicleId") as string,
      type: form.get("type") as string,
      description: form.get("description") as string || undefined,
      cost: Number(form.get("cost") || 0),
    };

    const res = await fetch("/api/maintenance", {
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
    fetchVehicles();
  };

  const handleComplete = async (id: string) => {
    if (!confirm("Mark this maintenance as completed?")) return;
    const res = await fetch(`/api/maintenance/${id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error);
      return;
    }
    fetchLogs();
    fetchVehicles();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Maintenance</h1>
          <p className="text-muted-foreground">Track vehicle maintenance records</p>
        </div>
        {canWrite && (
          <Button onClick={() => { setShowForm(true); setFormError(""); }}>
            <Plus className="h-4 w-4 mr-2" /> New Maintenance
          </Button>
        )}
      </div>

      <div className="flex gap-3">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <Wrench className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No maintenance records found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Vehicle</th>
                <th className="text-left p-3 font-medium">Type</th>
                <th className="text-left p-3 font-medium">Description</th>
                <th className="text-left p-3 font-medium">Cost</th>
                <th className="text-left p-3 font-medium">Start Date</th>
                <th className="text-left p-3 font-medium">End Date</th>
                <th className="text-left p-3 font-medium">Status</th>
                {canWrite && <th className="text-left p-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-t hover:bg-muted/30">
                  <td className="p-3">
                    <div className="font-mono text-xs">{log.vehicle.registrationNo}</div>
                    <div className="text-xs text-muted-foreground">{log.vehicle.name}</div>
                  </td>
                  <td className="p-3">{log.type}</td>
                  <td className="p-3 text-muted-foreground">{log.description || "-"}</td>
                  <td className="p-3 font-medium">{formatCurrency(log.cost)}</td>
                  <td className="p-3">{formatDate(log.startDate)}</td>
                  <td className="p-3">{log.endDate ? formatDate(log.endDate) : "-"}</td>
                  <td className="p-3">
                    <Badge variant={log.status === "Active" ? "warning" : "success"}>
                      {log.status}
                    </Badge>
                  </td>
                  {canWrite && (
                    <td className="p-3">
                      {log.status === "Active" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600"
                          onClick={() => handleComplete(log.id)}
                          title="Mark Complete"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Maintenance Record</DialogTitle>
            <DialogDescription>Vehicle status will automatically change to In Shop</DialogDescription>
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
                  <option key={v.id} value={v.id}>
                    {v.registrationNo} - {v.name} ({v.status})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="type">Maintenance Type</Label>
              <Select id="type" name="type" required>
                <option value="">Select Type</option>
                <option value="Oil Change">Oil Change</option>
                <option value="Tire Replacement">Tire Replacement</option>
                <option value="Engine Repair">Engine Repair</option>
                <option value="Brake Service">Brake Service</option>
                <option value="General Service">General Service</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="description">Description</Label>
              <Input id="description" name="description" placeholder="Optional details..." />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cost">Estimated Cost ($)</Label>
              <Input id="cost" name="cost" type="number" min="0" step="0.01" defaultValue="0" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
