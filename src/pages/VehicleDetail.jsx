import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Star,
  Gauge,
  Calendar,
  Settings,
  AlertTriangle,
  Wrench,
  ShoppingBag,
  MessageCircle,
  Edit,
  Fuel,
  Cog } from
"lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import MaintenanceTimeline from "@/components/maintenance/MaintenanceTimeline";
import DiagnosticCodeCard from "@/components/diagnostics/DiagnosticCodeCard";
import { motion } from "framer-motion";

export default function VehicleDetailPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const vehicleId = urlParams.get('id');
  const queryClient = useQueryClient();

  const { data: vehicle, isLoading: vehicleLoading } = useQuery({
    queryKey: ['vehicle', vehicleId],
    queryFn: () => base44.entities.Vehicle.filter({ id: vehicleId }),
    select: (data) => data[0]
  });

  const { data: maintenanceLogs = [] } = useQuery({
    queryKey: ['maintenance', vehicleId],
    queryFn: () => base44.entities.MaintenanceLog.filter({ vehicle_id: vehicleId }, '-service_date')
  });

  const { data: diagnosticCodes = [] } = useQuery({
    queryKey: ['diagnostics', vehicleId],
    queryFn: () => base44.entities.DiagnosticCode.filter({ vehicle_id: vehicleId, is_resolved: false })
  });

  const updateMaintenanceMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MaintenanceLog.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance', vehicleId] })
  });

  const handleCompleteMaintenance = (log) => {
    updateMaintenanceMutation.mutate({
      id: log.id,
      data: { is_completed: true, is_scheduled: false, service_date: new Date().toISOString().split('T')[0] }
    });
  };

  if (vehicleLoading || !vehicle) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>);

  }

  const activeCodes = diagnosticCodes.filter((c) => !c.is_resolved);
  const criticalCodes = activeCodes.filter((c) => c.severity === 'critical');

  return (
    <div className="bg-slate-950 pb-24 min-h-screen from-slate-50 via-white to-blue-50">
      {/* Hero Section */}
      <div className="relative h-56 overflow-hidden">
        <img
          src={vehicle.image_url || "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&h=400&fit=crop"}
          alt={vehicle.model}
          className="w-full h-full object-cover" />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        
        <Link to={createPageUrl('Garage')} className="absolute top-4 left-4">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>

        <Button variant="ghost" size="icon" className="absolute top-4 right-4 text-white hover:bg-white/20">
          <Edit className="w-5 h-5" />
        </Button>

        <div className="absolute bottom-4 left-4 right-4 text-white">
          <div className="flex items-center gap-2 mb-1">
            {vehicle.is_primary &&
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            }
            <span className="text-sm text-white/80">{vehicle.year}</span>
          </div>
          <h1 className="text-2xl font-bold">{vehicle.nickname || `${vehicle.make} ${vehicle.model}`}</h1>
          <p className="text-white/80">{vehicle.trim}</p>
        </div>
      </div>

      {/* Alert Banner */}
      {criticalCodes.length > 0 &&
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-4 -mt-4 relative z-10">

          <Card className="p-3 bg-red-500 text-white border-0 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5" />
            <div className="flex-1">
              <p className="font-medium">{criticalCodes.length} Critical Issue{criticalCodes.length > 1 ? 's' : ''}</p>
              <p className="text-sm text-red-100">Immediate attention recommended</p>
            </div>
            <Link to={createPageUrl('Diagnostics') + `?vehicle=${vehicleId}`}>
              <Button size="sm" variant="secondary">View</Button>
            </Link>
          </Card>
        </motion.div>
      }

      <Link className="block bg-zinc-950 text-white rounded-xl p-4 mx-4 mt-4" to={createPageUrl('Modspec')+'?vehicle='+encodeURIComponent(vehicleId)}>
        <strong className="italic">MOD<span style={{color:'#ff5a00'}}>SPEC</span></strong> · Open 3D workshop →
      </Link>
      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-2 p-4">
        <Card className="p-3 text-center border-0 shadow-sm">
          <Gauge className="w-5 h-5 mx-auto text-blue-600 mb-1" />
          <p className="text-xs text-slate-500">Mileage</p>
          <p className="font-bold text-sm">{vehicle.mileage?.toLocaleString() || '—'}</p>
        </Card>
        <Card className="p-3 text-center border-0 shadow-sm">
          <Fuel className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
          <p className="text-xs text-slate-500">Fuel</p>
          <p className="font-bold text-sm">{vehicle.fuel_type || '—'}</p>
        </Card>
        <Card className="p-3 text-center border-0 shadow-sm">
          <Cog className="w-5 h-5 mx-auto text-purple-600 mb-1" />
          <p className="text-xs text-slate-500">Trans</p>
          <p className="font-bold text-sm truncate">{vehicle.transmission || '—'}</p>
        </Card>
        <Card className="p-3 text-center border-0 shadow-sm">
          <Settings className="w-5 h-5 mx-auto text-amber-600 mb-1" />
          <p className="text-xs text-slate-500">Drive</p>
          <p className="font-bold text-sm">{vehicle.drivetrain || '—'}</p>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-3 px-4 mb-4">
        <Link to={createPageUrl('Diagnostics') + `?vehicle=${vehicleId}`}>
          <Card className="bg-slate-600 text-card-foreground p-3 text-center rounded-xl shadow cursor-pointer hover:shadow-md transition-all border-0 from-red-50 to-white">
            <AlertTriangle className="w-6 h-6 mx-auto text-red-500 mb-1" />
            <p className="text-xs font-medium">Diagnostics</p>
            {activeCodes.length > 0 &&
            <Badge className="mt-1 bg-red-100 text-red-700 text-xs">{activeCodes.length}</Badge>
            }
          </Card>
        </Link>
        <Link to={createPageUrl('Parts') + `?vehicle=${vehicleId}`}>
          <Card className="p-3 text-center cursor-pointer hover:shadow-md transition-all border-0 bg-gradient-to-br from-emerald-50 to-white">
            <ShoppingBag className="w-6 h-6 mx-auto text-emerald-500 mb-1" />
            <p className="text-xs font-medium">Find Parts</p>
          </Card>
        </Link>
        <Link to={createPageUrl('Assistant') + `?vehicle=${vehicleId}`}>
          <Card className="p-3 text-center cursor-pointer hover:shadow-md transition-all border-0 bg-gradient-to-br from-blue-50 to-white">
            <MessageCircle className="w-6 h-6 mx-auto text-blue-500 mb-1" />
            <p className="text-xs font-medium">AI Help</p>
          </Card>
        </Link>
      </div>

      {/* Tabs */}
      <div className="px-4">
        <Tabs defaultValue="maintenance" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-slate-100 rounded-xl p-1">
            <TabsTrigger value="maintenance" className="rounded-lg text-sm">Maintenance</TabsTrigger>
            <TabsTrigger value="codes" className="rounded-lg text-sm">Codes</TabsTrigger>
            <TabsTrigger value="specs" className="rounded-lg text-sm">Specs</TabsTrigger>
          </TabsList>

          <TabsContent value="maintenance" className="mt-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Service History</h3>
              <Link to={createPageUrl('Maintenance') + `?vehicle=${vehicleId}`}>
                <Button size="sm" variant="outline">
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </Link>
            </div>
            <MaintenanceTimeline
              logs={maintenanceLogs}
              onComplete={handleCompleteMaintenance} />

          </TabsContent>

          <TabsContent value="codes" className="mt-4 space-y-3">
            {diagnosticCodes.length === 0 ?
            <div className="text-center py-8 text-slate-500">
                <AlertTriangle className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p>No active diagnostic codes</p>
                <p className="text-sm">Your vehicle is running great!</p>
              </div> :

            diagnosticCodes.map((code) =>
            <DiagnosticCodeCard
              key={code.id}
              code={code}
              onViewDetails={() => {}} />

            )
            }
          </TabsContent>

          <TabsContent value="specs" className="mt-4">
            <Card className="p-4 border-0 shadow-sm space-y-3">
              <div className="flex justify-between py-2 border-b">
                <span className="text-slate-500">VIN</span>
                <span className="font-mono text-sm">{vehicle.vin}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-slate-500">Engine</span>
                <span className="font-medium">{vehicle.engine || '—'}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-slate-500">Drivetrain</span>
                <span className="font-medium">{vehicle.drivetrain || '—'}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-slate-500">Transmission</span>
                <span className="font-medium">{vehicle.transmission || '—'}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-slate-500">Fuel Type</span>
                <span className="font-medium">{vehicle.fuel_type || '—'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Color</span>
                <span className="font-medium">{vehicle.color || '—'}</span>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>);

}

function Plus({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>);

}