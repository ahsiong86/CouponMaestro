import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Users, DollarSign, Percent, ShoppingCart } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import type { CouponTemplate } from "@shared/schema";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  trend?: 'up' | 'down';
}

function MetricCard({ title, value, change, icon, trend }: MetricCardProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold mt-2" data-testid={`text-metric-${title.toLowerCase().replace(/\s+/g, '-')}`}>{value}</p>
          {change !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              {trend === 'up' ? (
                <TrendingUp className="h-4 w-4 text-success" />
              ) : (
                <TrendingDown className="h-4 w-4 text-destructive" />
              )}
              <span className={`text-sm ${trend === 'up' ? 'text-success' : 'text-destructive'}`}>
                {Math.abs(change)}%
              </span>
            </div>
          )}
        </div>
        <div className="p-3 bg-primary/10 rounded-lg">
          {icon}
        </div>
      </div>
    </Card>
  );
}

export default function Analytics() {
  const [selectedTemplate, setSelectedTemplate] = useState<string>("all");
  
  const { data: templates } = useQuery<CouponTemplate[]>({
    queryKey: ['/api/templates'],
  });

  const { data: analytics } = useQuery({
    queryKey: ['/api/analytics', selectedTemplate],
  });

  // Mock analytics data (will be replaced with real data from backend)
  const mockAnalytics = {
    totalClaimed: 1247,
    totalUsed: 856,
    redemptionRate: 68.6,
    newUserAcquisition: 124,
    totalCost: 42850,
    totalRevenue: 128550,
    roi: 3.0,
  };

  const stats = analytics || mockAnalytics;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Track performance metrics and ROI for your coupon campaigns
          </p>
        </div>
        
        <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
          <SelectTrigger className="w-[250px]" data-testid="select-template-filter">
            <SelectValue placeholder="Select template" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Templates</SelectItem>
            {templates?.map((template) => (
              <SelectItem key={template.id} value={template.id}>
                {template.displayName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Claimed"
          value={stats.totalClaimed.toLocaleString()}
          change={12.5}
          trend="up"
          icon={<ShoppingCart className="h-6 w-6 text-primary" />}
        />
        <MetricCard
          title="Total Used"
          value={stats.totalUsed.toLocaleString()}
          change={8.3}
          trend="up"
          icon={<DollarSign className="h-6 w-6 text-primary" />}
        />
        <MetricCard
          title="Redemption Rate"
          value={`${stats.redemptionRate}%`}
          change={5.2}
          trend="up"
          icon={<Percent className="h-6 w-6 text-primary" />}
        />
        <MetricCard
          title="New Users"
          value={stats.newUserAcquisition.toLocaleString()}
          change={15.7}
          trend="up"
          icon={<Users className="h-6 w-6 text-primary" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Cost Analysis</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Total Discount Cost</p>
                <p className="text-2xl font-bold" data-testid="text-total-cost">
                  ${stats.totalCost.toLocaleString()}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-destructive" />
            </div>
            
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue Generated</p>
                <p className="text-2xl font-bold text-success" data-testid="text-total-revenue">
                  ${stats.totalRevenue.toLocaleString()}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-success" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Return on Investment</h3>
          <div className="flex items-center justify-center h-40">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">ROI Multiplier</p>
              <p className="text-6xl font-bold text-success" data-testid="text-roi">
                {stats.roi.toFixed(1)}x
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                For every $1 spent, ${stats.roi.toFixed(2)} earned
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Performance Overview</h3>
        <div className="h-64 flex items-center justify-center text-muted-foreground">
          Chart visualization would be displayed here (using Recharts)
        </div>
      </Card>
    </div>
  );
}
