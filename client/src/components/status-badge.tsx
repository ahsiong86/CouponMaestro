import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusType = 'active' | 'inactive' | 'expired' | 'voided' | 'unused' | 'used';

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
}

const statusConfig = {
  active: {
    label: 'Active',
    className: 'bg-success/10 text-success hover:bg-success/20',
  },
  inactive: {
    label: 'Inactive',
    className: 'bg-muted text-muted-foreground hover:bg-muted/80',
  },
  expired: {
    label: 'Expired',
    className: 'bg-warning/10 text-warning hover:bg-warning/20',
  },
  voided: {
    label: 'Voided',
    className: 'bg-destructive/10 text-destructive hover:bg-destructive/20',
  },
  unused: {
    label: 'Unused',
    className: 'bg-primary/10 text-primary hover:bg-primary/20',
  },
  used: {
    label: 'Used',
    className: 'bg-muted text-muted-foreground hover:bg-muted/80',
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <Badge 
      variant="outline" 
      className={cn(config.className, className)}
      data-testid={`badge-status-${status}`}
    >
      {config.label}
    </Badge>
  );
}
