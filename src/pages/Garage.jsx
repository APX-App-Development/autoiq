import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Car, Sparkles } from "lucide-react";
import VehicleCard from "@/components/vehicles/VehicleCard";
import AddVehicleModal from "@/components/vehicles/AddVehicleModal";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function GaragePage() {
  const [showAddModal, setShowAddModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => base44.entities.Vehicle.list()
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Vehicle.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] })
  });

  const handleDelete = (vehicle) => {
    if (confirm(`Remove ${vehicle.nickname || vehicle.model} from your garage?`)) {
      deleteMutation.mutate(vehicle.id);
    }
  };

  return (
    <div className="min-h-screen bg-black p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">My Garage</h1>
          <p className="text-zinc-500 text-sm">{vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''}</p>
        </div>
        <Button 
          onClick={() => setShowAddModal(true)}
          className="bg-red-600 hover:bg-red-700 rounded-full shadow-lg shadow-red-500/20"
        >
          <Plus className="w-5 h-5 mr-1" />
          Add
        </Button>
      </div>

      {/* Vehicles Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="h-72 animate-pulse bg-zinc-900 border-zinc-800" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16"
        >
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-zinc-900 flex items-center justify-center">
            <Car className="w-10 h-10 text-zinc-600" />
          </div>
          <h2 className="text-xl font-semibold mb-2 text-white">Your garage is empty</h2>
          <p className="text-zinc-500 mb-6">Add your first vehicle to get started</p>
          <Button 
            onClick={() => setShowAddModal(true)}
            size="lg"
            className="bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/20"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Your First Vehicle
          </Button>
        </motion.div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {vehicles.map((vehicle, idx) => (
              <motion.div
                key={vehicle.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Link to={createPageUrl('VehicleDetail') + `?id=${vehicle.id}`}>
                  <VehicleCard 
                    vehicle={vehicle}
                    onDelete={(e) => { e.preventDefault(); handleDelete(vehicle); }}
                  />
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Quick Actions */}
      {vehicles.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8"
        >
          <h3 className="text-sm font-medium text-zinc-500 mb-3">Quick Actions</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Link to={createPageUrl('Diagnostics')}>
              <Card className="p-4 cursor-pointer hover:border-red-600/50 transition-all bg-zinc-900 border-zinc-800">
                <Sparkles className="w-6 h-6 text-red-500 mb-2" />
                <p className="font-medium text-sm text-white">Run Diagnostics</p>
              </Card>
            </Link>
            <Link to={createPageUrl('Assistant')}>
              <Card className="p-4 cursor-pointer hover:border-red-600/50 transition-all bg-zinc-900 border-zinc-800">
                <Sparkles className="w-6 h-6 text-red-500 mb-2" />
                <p className="font-medium text-sm text-white">Ask AI Assistant</p>
              </Card>
            </Link>
          </div>
        </motion.div>
      )}

      <AddVehicleModal 
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['vehicles'] })}
      />
    </div>
  );
}