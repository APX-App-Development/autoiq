import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, ExternalLink, Check, Package, TrendingDown, Award } from "lucide-react";

const categoryColors = {
  brakes: 'bg-red-100 text-red-700',
  suspension: 'bg-blue-100 text-blue-700',
  engine: 'bg-amber-100 text-amber-700',
  electrical: 'bg-yellow-100 text-yellow-700',
  interior: 'bg-purple-100 text-purple-700',
  exterior: 'bg-green-100 text-green-700',
  performance: 'bg-orange-100 text-orange-700',
  maintenance: 'bg-slate-100 text-slate-700',
  other: 'bg-gray-100 text-gray-700'
};

export default function PartCard({ part, onBuy, compact = false }) {
  const prices = part.prices || [];
  const sortedPrices = [...prices].sort((a, b) => a.price - b.price);
  const bestPrice = sortedPrices[0];
  const bestRated = [...prices].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];

  if (compact) {
    return (
      <Card className="p-4 border-0 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
            {part.image_url ? (
              <img src={part.image_url} alt={part.name} className="w-full h-full object-cover rounded-xl" />
            ) : (
              <Package className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold truncate">{part.name}</h4>
            <p className="text-sm text-slate-500">{part.brand}</p>
            {bestPrice && (
              <p className="text-lg font-bold text-emerald-600">${bestPrice.price?.toFixed(2)}</p>
            )}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all">
      {/* Image */}
      <div className="relative h-48 bg-slate-100">
        {part.image_url ? (
          <img src={part.image_url} alt={part.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-16 h-16 text-slate-300" />
          </div>
        )}
        
        <div className="absolute top-3 left-3 flex gap-2">
          <Badge className={`${categoryColors[part.category]} border-0`}>
            {part.category?.replace('_', ' ')}
          </Badge>
          {part.is_oem && (
            <Badge className="bg-slate-900 text-white border-0">OEM</Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-3">
          <h3 className="font-bold text-lg line-clamp-2">{part.name}</h3>
          <p className="text-sm text-slate-500">{part.brand} • {part.part_number}</p>
        </div>

        {/* Price Comparison */}
        {prices.length > 0 && (
          <div className="space-y-2 mb-4">
            {sortedPrices.slice(0, 3).map((price, idx) => (
              <div 
                key={idx} 
                className={`flex items-center justify-between p-2 rounded-lg ${idx === 0 ? 'bg-emerald-50' : 'bg-slate-50'}`}
              >
                <div className="flex items-center gap-2">
                  {idx === 0 && <TrendingDown className="w-4 h-4 text-emerald-600" />}
                  {price === bestRated && idx !== 0 && <Award className="w-4 h-4 text-amber-500" />}
                  <span className="text-sm font-medium">{price.retailer}</span>
                </div>
                <div className="flex items-center gap-3">
                  {price.rating && (
                    <div className="flex items-center gap-1 text-sm text-slate-500">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {price.rating}
                    </div>
                  )}
                  <span className={`font-bold ${idx === 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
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
            className="w-full bg-emerald-600 hover:bg-emerald-700"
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