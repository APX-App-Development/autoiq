import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Gauge, Calendar, MoreVertical, Star, Wrench } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format } from "date-fns";

export default function VehicleCard({ vehicle, onSelect, onEdit, onDelete, compact = false }) {
  const getVehicleImage = () => {
    if (vehicle.image_url) return vehicle.image_url;
    return `https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=250&fit=crop`;
  };

  if (compact) {
    return (
      <Card 
        className="p-4 cursor-pointer hover:border-red-600/50 transition-all duration-300 bg-zinc-900 border-zinc-800"
        onClick={() => onSelect?.(vehicle)}
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-zinc-800">
            <img src={getVehicleImage()} alt={vehicle.model} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-white truncate">
              {vehicle.nickname || `${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            </p>
            <p className="text-sm text-zinc-500">{vehicle.trim || vehicle.engine}</p>
          </div>
          {vehicle.is_primary && (
            <Star className="w-4 h-4 text-red-500 fill-red-500" />
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden shadow-lg hover:shadow-red-500/10 hover:border-red-600/50 transition-all duration-300 bg-zinc-900 border-zinc-800">
      <div className="relative h-44 overflow-hidden">
        <img 
          src={getVehicleImage()} 
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        
        {vehicle.is_primary && (
          <Badge className="absolute top-3 left-3 bg-red-600 hover:bg-red-700 border-0 shadow-lg shadow-red-500/20">
            <Star className="w-3 h-3 mr-1 fill-current" /> Primary
          </Badge>
        )}
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 text-white hover:bg-white/20"
            >
              <MoreVertical className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
            <DropdownMenuItem onClick={() => onEdit?.(vehicle)} className="text-white hover:bg-zinc-800">
              Edit Vehicle
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete?.(vehicle)} className="text-red-500 hover:bg-zinc-800">
              Remove Vehicle
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="absolute bottom-3 left-3 right-3 text-white">
          <h3 className="text-xl font-bold">
            {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
          </h3>
          <p className="text-sm text-zinc-400">{vehicle.year} • {vehicle.trim}</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-black/50 rounded-xl border border-zinc-800">
            <Gauge className="w-5 h-5 mx-auto text-red-500 mb-1" />
            <p className="text-xs text-zinc-500">Mileage</p>
            <p className="font-semibold text-sm text-white">{vehicle.mileage?.toLocaleString() || '—'}</p>
          </div>
          <div className="text-center p-3 bg-black/50 rounded-xl border border-zinc-800">
            <Car className="w-5 h-5 mx-auto text-red-500 mb-1" />
            <p className="text-xs text-zinc-500">Engine</p>
            <p className="font-semibold text-sm truncate text-white">{vehicle.engine || '—'}</p>
          </div>
          <div className="text-center p-3 bg-black/50 rounded-xl border border-zinc-800">
            <Wrench className="w-5 h-5 mx-auto text-red-500 mb-1" />
            <p className="text-xs text-zinc-500">Last Service</p>
            <p className="font-semibold text-sm text-white">
              {vehicle.last_service_date ? format(new Date(vehicle.last_service_date), 'MMM d') : '—'}
            </p>
          </div>
        </div>

        <Button 
          className="w-full bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/20"
          onClick={() => onSelect?.(vehicle)}
        >
          View Details
        </Button>
      </div>
    </Card>
  );
}