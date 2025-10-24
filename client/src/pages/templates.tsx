import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Power, PowerOff, XCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import type { CouponTemplate } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Templates() {
  const { toast } = useToast();
  const { data: templates, isLoading } = useQuery<CouponTemplate[]>({
    queryKey: ['/api/templates'],
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => apiRequest('POST', `/api/templates/${id}/activate`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      toast({ title: "Template activated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => apiRequest('POST', `/api/templates/${id}/deactivate`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      toast({ title: "Template deactivated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const voidMutation = useMutation({
    mutationFn: (id: string) => apiRequest('POST', `/api/templates/${id}/void`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      toast({ title: "Template voided successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/templates/${id}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      toast({ title: "Template deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading templates...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">Coupon Templates</h1>
          <p className="text-muted-foreground mt-2">
            Manage coupon templates and their configurations
          </p>
        </div>
        <Link href="/templates/create">
          <Button data-testid="button-create-template">
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </Link>
      </div>

      <Card className="p-6">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Display Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Issuer</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templates && templates.length > 0 ? (
                templates.map((template) => (
                  <TableRow key={template.id} className="hover-elevate" data-testid={`row-template-${template.id}`}>
                    <TableCell className="font-mono text-sm" data-testid={`text-code-${template.id}`}>
                      {template.code}
                    </TableCell>
                    <TableCell className="font-medium">{template.displayName}</TableCell>
                    <TableCell className="capitalize">{template.type.replace('-', ' ')}</TableCell>
                    <TableCell>
                      <StatusBadge status={template.status as any} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{template.remainingStock} / {template.totalStock}</span>
                        {template.remainingStock / template.totalStock * 100 <= (template.stockAlertThreshold || 10) && (
                          <span className="text-warning text-xs">Low</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{template.issuerType}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(template.createdAt), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/templates/${template.id}/edit`}>
                          <Button variant="ghost" size="icon" data-testid={`button-edit-${template.id}`}>
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        {template.status === 'inactive' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => activateMutation.mutate(template.id)}
                            disabled={activateMutation.isPending}
                            data-testid={`button-activate-${template.id}`}
                          >
                            <Power className="h-4 w-4 text-success" />
                          </Button>
                        )}
                        {template.status === 'active' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => deactivateMutation.mutate(template.id)}
                            disabled={deactivateMutation.isPending}
                            data-testid={`button-deactivate-${template.id}`}
                          >
                            <PowerOff className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => voidMutation.mutate(template.id)}
                          disabled={voidMutation.isPending}
                          data-testid={`button-void-${template.id}`}
                        >
                          <XCircle className="h-4 w-4 text-destructive" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => deleteMutation.mutate(template.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-${template.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    No templates found. Create your first coupon template to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
