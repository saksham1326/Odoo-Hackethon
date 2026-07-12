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
import { Plus, Search, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { useSession } from "next-auth/react";
import { formatDate, isLicenseExpired } from "@/lib/utils";

interface Driver {
  id: string;
  name: string;
  licenseNumber: string;
  licenseCategory: string;
  licenseExpiry: string;
  contactNumber: string;
  safetyScore: number;
  status: string;
  _count?: { trips: number };
}

const statusColors: Record<string, "success" | "info" | "warning" | "destructive"> = {
  Available: "success",
  "On Trip": "info",
  "Off Duty": "warning",
  Suspended: "destructive",
};

export default function DriversPage() {
  const { data: session } = useSession();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [formError, setFormError] = useState("");

  const role = (session?.user as any)?.role;
  const canWrite = role === "FLEET_MANAGER" || role === "SAFETY_OFFICER";

  useEffect(() => {
    fetchDrivers();
  }, [search, statusFilter]);

  const fetchDrivers = async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);

    const res = await fetch(`/api/drivers?${params}`);
    const data = await res.json();
    setDrivers(data);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    const form = new FormData(e.currentTarget);
    const body = {
      name: form.get("name") as string,
      licenseNumber: form.get("licenseNumber") as string,
      licenseCategory: form.get("licenseCategory") as string,
      licenseExpiry: form.get("licenseExpiry") as string,
      contactNumber: form.get("contactNumber") as string,
      safetyScore: Number(form.get("safetyScore") || 100),
      status: form.get("status") as string || "Available",
    };

    const url = editingDriver ? `/api/drivers/${editingDriver.id}` : "/api/drivers";
    const method = editingDriver ? "PUT" : "POST";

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
    setEditingDriver(null);
    fetchDrivers();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this driver?")) return;
    const res = await fetch(`/api/drivers/${id}`, { method: "DELETE" });
    if (res.ok) {
      fetchDrivers();
    } else {
      const data = await res.json();
      alert(data.error);
    }
  };

  const getSafetyColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Drivers</h1>
          <p className="text-muted-foreground">Manage driver profiles and compliance</p>
        </div>
        {canWrite && (
          <Button onClick={() => { setEditingDriver(null); setShowForm(true); setFormError(""); }}>
            <Plus className="h-4 w-4 mr-2" /> Add Driver
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search drivers..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="On Trip">On Trip</option>
          <option value="Off Duty">Off Duty</option>
          <option value="Suspended">Suspended</option>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : drivers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <p className="text-muted-foreground">No drivers found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Name</th>
                <th className="text-left p-3 font-medium">License</th>
                <th className="text-left p-3 font-medium">Category</th>
                <th className="text-left p-3 font-medium">Expiry</th>
                <th className="text-left p-3 font-medium">Safety Score</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium">Trips</th>
                {canWrite && <th className="text-left p-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.id} className="border-t hover:bg-muted/30">
                  <td className="p-3 font-medium">{driver.name}</td>
                  <td className="p-3 font-mono">{driver.licenseNumber}</td>
                  <td className="p-3">{driver.licenseCategory}</td>
                  <td className="p-3">
                    <span className="flex items-center gap-1">
                      {formatDate(driver.licenseExpiry)}
                      {isLicenseExpired(driver.licenseExpiry) && (
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                      )}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`font-bold ${getSafetyColor(driver.safetyScore)}`}>
                      {driver.safetyScore}
                    </span>
                  </td>
                  <td className="p-3">
                    <Badge variant={statusColors[driver.status] || "secondary"}>
                      {driver.status}
                    </Badge>
                  </td>
                  <td className="p-3">{driver._count?.trips || 0}</td>
                  {canWrite && (
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { setEditingDriver(driver); setShowForm(true); setFormError(""); }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(driver.id)}>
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

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingDriver ? "Edit Driver" : "Add Driver"}</DialogTitle>
            <DialogDescription>
              {editingDriver ? "Update driver profile" : "Register a new driver"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md">
                {formError}
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" name="name" defaultValue={editingDriver?.name} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="licenseNumber">License Number</Label>
                <Input id="licenseNumber" name="licenseNumber" defaultValue={editingDriver?.licenseNumber} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="licenseCategory">Category</Label>
                <Select id="licenseCategory" name="licenseCategory" defaultValue={editingDriver?.licenseCategory || "B"}>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                  <option value="E">E</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="licenseExpiry">License Expiry</Label>
                <Input
                  id="licenseExpiry"
                  name="licenseExpiry"
                  type="date"
                  defaultValue={editingDriver?.licenseExpiry?.split("T")[0]}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contactNumber">Contact</Label>
                <Input id="contactNumber" name="contactNumber" defaultValue={editingDriver?.contactNumber} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="safetyScore">Safety Score</Label>
                <Input id="safetyScore" name="safetyScore" type="number" min="0" max="100" defaultValue={editingDriver?.safetyScore || 100} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={editingDriver?.status || "Available"}>
                  <option value="Available">Available</option>
                  <option value="On Trip">On Trip</option>
                  <option value="Off Duty">Off Duty</option>
                  <option value="Suspended">Suspended</option>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">{editingDriver ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
