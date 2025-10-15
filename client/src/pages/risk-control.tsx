import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { AlertTriangle, Shield, Activity, Clock } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";

interface AlertCardProps {
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  icon: React.ReactNode;
}

function AlertCard({ title, description, severity, icon }: AlertCardProps) {
  const severityColors = {
    low: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    medium: 'bg-warning/10 text-warning border-warning/20',
    high: 'bg-destructive/10 text-destructive border-destructive/20',
  };

  return (
    <Card className={`p-4 border ${severityColors[severity]}`}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-background/50">
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm mt-1 opacity-90">{description}</p>
        </div>
        <Badge variant="outline" className={severityColors[severity]}>
          {severity.toUpperCase()}
        </Badge>
      </div>
    </Card>
  );
}

export default function RiskControl() {
  const { data: riskData } = useQuery({
    queryKey: ['/api/risk-control'],
  });

  // Mock data (will be replaced with real data)
  const mockData = {
    rateLimitStatus: [
      { identifier: '192.168.1.100', type: 'IP', attempts: 4, limit: 5, resetIn: 45 },
      { identifier: 'user_12345', type: 'UserID', attempts: 3, limit: 5, resetIn: 30 },
      { identifier: 'device_abc123', type: 'DeviceID', attempts: 5, limit: 5, resetIn: 20 },
    ],
    alerts: [
      {
        id: '1',
        type: 'stock',
        message: 'Template "Summer Sale" stock below 10% threshold',
        severity: 'high' as const,
        timestamp: new Date().toISOString(),
      },
      {
        id: '2',
        type: 'budget',
        message: 'Template "Black Friday" approaching budget limit',
        severity: 'medium' as const,
        timestamp: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
  };

  const data = riskData || mockData;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold">Risk Control</h1>
        <p className="text-muted-foreground mt-2">
          Monitor security measures and abuse prevention systems
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Rate Limiting Active</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Current Load</span>
              <span className="font-medium">68%</span>
            </div>
            <Progress value={68} className="h-2" />
            <p className="text-xs text-muted-foreground mt-2">
              5 requests per minute per identifier
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="h-5 w-5 text-success" />
            <h3 className="font-semibold">Active Monitors</h3>
          </div>
          <div className="text-3xl font-bold text-success">3</div>
          <p className="text-sm text-muted-foreground mt-2">
            Stock alerts, Budget warnings, Abuse detection
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="h-5 w-5 text-warning" />
            <h3 className="font-semibold">Active Alerts</h3>
          </div>
          <div className="text-3xl font-bold text-warning">{data.alerts.length}</div>
          <p className="text-sm text-muted-foreground mt-2">
            Requires attention
          </p>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Active Alerts</h2>
        {data.alerts.map((alert) => (
          <AlertCard
            key={alert.id}
            title={alert.type === 'stock' ? 'Stock Alert' : 'Budget Warning'}
            description={alert.message}
            severity={alert.severity}
            icon={
              alert.type === 'stock' ? 
                <AlertTriangle className="h-5 w-5" /> : 
                <Activity className="h-5 w-5" />
            }
          />
        ))}
      </div>

      <Card className="p-6">
        <h2 className="text-2xl font-semibold mb-4">Rate Limit Status</h2>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Identifier</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Limit</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Reset In</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rateLimitStatus.map((item, idx) => {
                const usage = (item.attempts / item.limit) * 100;
                return (
                  <TableRow key={idx} className="hover-elevate">
                    <TableCell className="font-mono text-sm">{item.identifier}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.type}</Badge>
                    </TableCell>
                    <TableCell>{item.attempts}</TableCell>
                    <TableCell>{item.limit}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={usage} className="h-2 w-24" />
                        <span className="text-sm">{usage.toFixed(0)}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {item.resetIn}s
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
