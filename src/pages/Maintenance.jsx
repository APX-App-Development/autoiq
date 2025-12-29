import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Wrench,
  Calendar,
  Gauge,
  Loader2,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import MaintenanceTimeline from "@/components/maintenance/MaintenanceTimeline";
import { motion, AnimatePresence } from "framer-motion";
import { format, addMonths, addDays } from "date-fns";

const MAINTENANCE_TYPES = [
  { id: 'oil_change', label: 'Oil Change', interval: '3 months / 5,000 mi' },
  { id: 'brakes', label: 'Brakes', interval: '50,000 mi' },
  { id: 'tires', label: 'Tires', interval: '6 months / 10,000 mi' },
  { id: 'fluids', label: 'Fluids', interval: '30,000 mi' },
  { id: 'filters', label: 'Filters', interval: '15,000 mi' },
  { id: 'battery', label: 'Battery', interval: '3-5 years' },
  { id: 'transmission', label: 'Transmission', interval: '60,000 mi' },
  { id: 'inspection', label: 'Inspection', interval: '12 months' },
  { id: 'other', label: 'Other', interval: 'As needed' }
];

export default function MaintenancePage() {
  const urlParams = new URLSearchParams(window.location.search);
  const vehicleIdParam = urlParams.get('vehicle');
  
  const [selectedVehicle, setSelectedVehicle] = useState(vehicleIdParam || '');
  const [showAddModal, setShowAddModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [newLog, setNewLog] = useState({
    type: '',
    title: '',
    description: '',
    service_date: format(new Date(), 'yyyy-MM-dd'),
    mileage_at_service: '',
    cost: '',
    shop_name: '',
    is_scheduled: false
  });
  const queryClient = useQueryClient();

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => base44.entities.Vehicle.list()
  });

  const { data: maintenanceLogs = [], isLoading } = useQuery({
    queryKey: ['maintenance', selectedVehicle],
    queryFn: () => selectedVehicle 
      ? base44.entities.MaintenanceLog.filter({ vehicle_id: selectedVehicle }, '-service_date')
      : base44.entities.MaintenanceLog.list('-service_date', 50)
  });

  const createLogMutation = useMutation({
    mutationFn: (data) => base44.entities.MaintenanceLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      setShowAddModal(false);
      resetForm();
    }
  });

  const updateLogMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MaintenanceLog.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] })
  });

  const resetForm = () => {
    setNewLog({
      type: '',
      title: '',
      description: '',
      service_date: format(new Date(), 'yyyy-MM-dd'),
      mileage_at_service: '',
      cost: '',
      shop_name: '',
      is_scheduled: false
    });
  };

  const handleAddLog = async () => {
    if (!newLog.type || !selectedVehicle) return;

    const typeLabel = MAINTENANCE_TYPES.find(t => t.id === newLog.type)?.label || newLog.type;
    
    await createLogMutation.mutateAsync({
      ...newLog,
      vehicle_id: selectedVehicle,
      title: newLog.title || typeLabel,
      mileage_at_service: newLog.mileage_at_service ? parseInt(newLog.mileage_at_service) : null,
      cost: newLog.cost ? parseFloat(newLog.cost) : null,
      is_completed: !newLog.is_scheduled
    });
  };

  const generateSchedule = async () => {
    if (!selectedVehicle) return;
    
    setGenerating(true);
    
    const vehicle = vehicles.find(v => v.id === selectedVehicle);
    
    const schedule = await base44.integrations.Core.InvokeLLM({
      prompt: `Create a maintenance schedule for a ${vehicle.year} ${vehicle.make} ${vehicle.model} with ${vehicle.mileage || 50000} miles. Include upcoming maintenance items for the next 12 months with specific dates and mileage intervals.`,
      response_json_schema: {
        type: "object",
        properties: {
          schedule: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: { type: "string" },
                title: { type: "string" },
                description: { type: "string" },
                due_in_days: { type: "number" },
                due_at_mileage: { type: "number" },
                priority: { type: "string" }
              }
            }
          }
        }
      }
    });

    // Create scheduled maintenance items
    for (const item of schedule.schedule || []) {
      const dueDate = addDays(new Date(), item.due_in_days || 30);
      await base44.entities.MaintenanceLog.create({
        vehicle_id: selectedVehicle,
        type: item.type || 'other',
        title: item.title,
        description: item.description,
        next_due_date: format(dueDate, 'yyyy-MM-dd'),
        next_due_mileage: item.due_at_mileage,
        is_scheduled: true,
        is_completed: false
      });
    }

    queryClient.invalidateQueries({ queryKey: ['maintenance'] });
    setGenerating(false);
  };

  const handleCompleteMaintenance = (log) => {
    updateLogMutation.mutate({
      id: log.id,
      data: { 
        is_completed: true, 
        is_scheduled: false, 
        service_date: format(new Date(), 'yyyy-MM-dd')
      }
    });
  };

  const scheduledLogs = maintenanceLogs.filter(l => l.is_scheduled && !l.is_completed);
  const completedLogs = maintenanceLogs.filter(l => l.is_completed);
  const selectedVehicleData = vehicles.find(v => v.id === selectedVehicle);

  return (
    <div className="min-h-screen bg-black p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Maintenance</h1>
          <p className="text-zinc-500 text-sm">Track & schedule service</p>
        </div>
        <Button 
          onClick={() => setShowAddModal(true)}
          className="bg-red-600 hover:bg-red-700 rounded-full shadow-lg shadow-red-500/20"
          disabled={!selectedVehicle}
        >
          <Plus className="w-5 h-5 mr-1" />
          Add
        </Button>
      </div>

      {/* Vehicle Selector */}
      <Card className="p-4 mb-6 bg-zinc-900 border-zinc-800">
        <Label className="text-sm text-zinc-500 mb-2 block">Select Vehicle</Label>
        <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
          <SelectTrigger className="bg-black border-zinc-800 text-white">
            <SelectValue placeholder="Choose a vehicle" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            {vehicles.map(v => (
              <SelectItem key={v.id} value={v.id} className="text-white hover:bg-zinc-800">
                {v.nickname || `${v.year} ${v.make} ${v.model}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Card>

      {/* AI Schedule Generator */}
      {selectedVehicle && scheduledLogs.length === 0 && (
        <Card className="p-4 mb-6 bg-gradient-to-r from-red-600 to-red-700 border-0 text-white shadow-lg shadow-red-500/20">
          <div className="flex items-center gap-4">
            <Sparkles className="w-10 h-10" />
            <div className="flex-1">
              <p className="font-bold">AI Maintenance Schedule</p>
              <p className="text-sm text-red-100">
                Generate a personalized maintenance schedule based on your vehicle
              </p>
            </div>
            <Button 
              variant="secondary" 
              onClick={generateSchedule}
              disabled={generating}
              className="bg-white text-red-600 hover:bg-zinc-100"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Generate'
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Stats */}
      {selectedVehicle && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="p-3 text-center bg-zinc-900 border-zinc-800">
            <Clock className="w-5 h-5 mx-auto text-amber-500 mb-1" />
            <p className="text-xl font-bold text-white">{scheduledLogs.length}</p>
            <p className="text-xs text-zinc-500">Upcoming</p>
          </Card>
          <Card className="p-3 text-center bg-zinc-900 border-zinc-800">
            <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-500 mb-1" />
            <p className="text-xl font-bold text-white">{completedLogs.length}</p>
            <p className="text-xs text-zinc-500">Completed</p>
          </Card>
          <Card className="p-3 text-center bg-zinc-900 border-zinc-800">
            <Gauge className="w-5 h-5 mx-auto text-red-500 mb-1" />
            <p className="text-xl font-bold text-white">{selectedVehicleData?.mileage?.toLocaleString() || '—'}</p>
            <p className="text-xs text-zinc-500">Miles</p>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-zinc-900 border border-zinc-800 rounded-xl p-1 mb-4">
          <TabsTrigger value="upcoming" className="rounded-lg data-[state=active]:bg-red-600">
            Upcoming ({scheduledLogs.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-red-600">
            History ({completedLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map(i => (
                <Card key={i} className="h-24 animate-pulse bg-zinc-900 border-zinc-800" />
              ))}
            </div>
          ) : scheduledLogs.length === 0 ? (
            <div className="text-center py-12 text-zinc-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-zinc-700" />
              <p className="font-medium text-white">No scheduled maintenance</p>
              <p className="text-sm">Add upcoming service or generate a schedule</p>
            </div>
          ) : (
            <MaintenanceTimeline 
              logs={scheduledLogs}
              onComplete={handleCompleteMaintenance}
            />
          )}
        </TabsContent>

        <TabsContent value="history">
          {completedLogs.length === 0 ? (
            <div className="text-center py-12 text-zinc-500">
              <Wrench className="w-12 h-12 mx-auto mb-3 text-zinc-700" />
              <p className="font-medium text-white">No service history</p>
              <p className="text-sm">Log your first maintenance record</p>
            </div>
          ) : (
            <MaintenanceTimeline logs={completedLogs} />
          )}
        </TabsContent>
      </Tabs>

      {/* Add Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Maintenance Record</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Type</Label>
              <Select 
                value={newLog.type} 
                onValueChange={(v) => setNewLog({...newLog, type: v, title: MAINTENANCE_TYPES.find(t => t.id === v)?.label || ''})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_TYPES.map(type => (
                    <SelectItem key={type.id} value={type.id}>
                      <div>
                        <span>{type.label}</span>
                        <span className="text-xs text-slate-400 ml-2">{type.interval}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Title</Label>
              <Input
                value={newLog.title}
                onChange={(e) => setNewLog({...newLog, title: e.target.value})}
                placeholder="e.g., Full synthetic oil change"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={newLog.service_date}
                  onChange={(e) => setNewLog({...newLog, service_date: e.target.value})}
                />
              </div>
              <div>
                <Label>Mileage</Label>
                <Input
                  type="number"
                  value={newLog.mileage_at_service}
                  onChange={(e) => setNewLog({...newLog, mileage_at_service: e.target.value})}
                  placeholder="e.g., 45000"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Cost ($)</Label>
                <Input
                  type="number"
                  value={newLog.cost}
                  onChange={(e) => setNewLog({...newLog, cost: e.target.value})}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Shop</Label>
                <Input
                  value={newLog.shop_name}
                  onChange={(e) => setNewLog({...newLog, shop_name: e.target.value})}
                  placeholder="Shop name"
                />
              </div>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                value={newLog.description}
                onChange={(e) => setNewLog({...newLog, description: e.target.value})}
                placeholder="Any additional notes..."
                rows={3}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="scheduled"
                checked={newLog.is_scheduled}
                onChange={(e) => setNewLog({...newLog, is_scheduled: e.target.checked})}
                className="rounded"
              />
              <Label htmlFor="scheduled" className="text-sm font-normal">
                This is a future scheduled service
              </Label>
            </div>

            <Button 
              onClick={handleAddLog}
              disabled={!newLog.type || createLogMutation.isPending}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              {createLogMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Record
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}