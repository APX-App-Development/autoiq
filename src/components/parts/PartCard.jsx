import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, ExternalLink, Check, Package, TrendingDown, Award } from "lucide-react";

const categoryColors = {
  brakes: 'bg-red-600/20 text-red-400 border-red-600/30',
  suspension: 'bg-blue-600/20 text-blue-400 border-blue-600/30',
  engine: 'bg-amber-600/20 text-amber-400 border-amber-600/30',
  electrical: 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30',
  interior: 'bg-purple-600/20 text-purple-400 border-purple-600/30',
  exterior: 'bg-green-600/20 text-green-400 border-green-600/30',
  performance: 'bg-orange-600/20 text-orange-400 border-orange-600/30',
  maintenance: 'bg-zinc-700/30 text-zinc-400 border-zinc-700/50',
  other: 'bg-gray-700/30 text-gray-400 border-gray-700/50'
};

export default function PartCard({ part, onBuy, compact = false }) {
  const prices = part.prices || [];
  const sortedPrices = [...prices].sort((a, b) => a.price - b.price);
  const bestPrice = sortedPrices[0];
  const bestRated = [...prices].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];

  if (compact) {
    return (
      <Card className="p-4 bg-zinc-900 border-zinc-800 hover:border-red-600/50 transition-all">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-black flex items-center justify-center flex-shrink-0 border border-zinc-800">
            {part.image_url ? (
              <img src={part.image_url} alt={part.name} className="w-full h-full object-cover rounded-xl" />
            ) : (
              <Package className="w-8 h-8 text-zinc-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold truncate text-white">{part.name}</h4>
            <p className="text-sm text-zinc-500">{part.brand}</p>
            {bestPrice && (
              <p className="text-lg font-bold text-red-500">${bestPrice.price?.toFixed(2)}</p>
            )}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden shadow-lg hover:border-red-600/50 transition-all bg-zinc-900 border-zinc-800">
      {/* Image */}
      <div className="relative h-48 bg-black">
        {part.image_url ? (
          <img src={part.image_url} alt={part.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-16 h-16 text-zinc-700" />
          </div>
        )}
        
        <div className="absolute top-3 left-3 flex gap-2">
          <Badge className={`${categoryColors[part.category]} border`}>
            {part.category?.replace('_', ' ')}
          </Badge>
          {part.is_oem && (
            <Badge className="bg-zinc-800 text-white border-zinc-700">OEM</Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-3">
          <h3 className="font-bold text-lg line-clamp-2 text-white">{part.name}</h3>
          <p className="text-sm text-zinc-500">{part.brand} • {part.part_number}</p>
        </div>

        {/* Price Comparison */}
        {prices.length > 0 && (
          <div className="space-y-2 mb-4">
            {sortedPrices.slice(0, 3).map((price, idx) => (
              <div 
                key={idx} 
                className={`flex items-center justify-between p-2 rounded-lg ${idx === 0 ? 'bg-red-600/10 border border-red-600/20' : 'bg-black/30 border border-zinc-800'}`}
              >
                <div className="flex items-center gap-2">
                  {idx === 0 && <TrendingDown className="w-4 h-4 text-red-500" />}
                  {price === bestRated && idx !== 0 && <Award className="w-4 h-4 text-amber-500" />}
                  <span className="text-sm font-medium text-white">{price.retailer}</span>
                </div>
                <div className="flex items-center gap-3">
                  {price.rating && (
                    <div className="flex items-center gap-1 text-sm text-zinc-400">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {price.rating}
                    </div>
                  )}
                  <span className={`font-bold ${idx === 0 ? 'text-red-500' : 'text-white'}`}>
                    ${price.price?.toFixed(2)}
                  </span>
                  {price.in_stock ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <span className="text-xs text-red-500">OOS</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Best Price CTA */}
        {bestPrice && (
          <Button 
            className="w-full bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/20"
            onClick={() => onBuy?.(part, bestPrice)}
          >
            Buy for ${bestPrice.price?.toFixed(2)} at {bestPrice.retailer}
            <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
        )}
      </div>
    </Card>
  );
}