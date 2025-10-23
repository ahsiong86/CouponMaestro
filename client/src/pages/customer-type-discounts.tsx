import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Edit, Trash2, Percent, ToggleLeft, ToggleRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { insertCustomerTypeDiscountSchema, type CustomerTypeDiscount, type InsertCustomerTypeDiscount } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function CustomerTypeDiscounts() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<CustomerTypeDiscount | null>(null);
  const { toast } = useToast();

  const form = useForm<InsertCustomerTypeDiscount>({
    resolver: zodResolver(insertCustomerTypeDiscountSchema),
    defaultValues: {
      customerType: 'retail',
      discountPercentage: 0,
      isActive: true,
      description: '',
    },
  });

  // Fetch all customer type discounts
  const { data: discounts = [], isLoading } = useQuery<CustomerTypeDiscount[]>({
    queryKey: ['/api/customer-type-discounts'],
  });

  // Create discount mutation
  const createMutation = useMutation({
    mutationFn: (data: InsertCustomerTypeDiscount) => 
      apiRequest('POST', '/api/customer-type-discounts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/customer-type-discounts'] });
      toast({
        title: "Discount configuration created",
        description: "Customer type discount has been created successfully.",
      });
      setIsCreateOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update discount mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertCustomerTypeDiscount> }) =>
      apiRequest('PATCH', `/api/customer-type-discounts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/customer-type-discounts'] });
      toast({
        title: "Discount configuration updated",
        description: "Customer type discount has been updated successfully.",
      });
      setEditingDiscount(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete discount mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest('DELETE', `/api/customer-type-discounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/customer-type-discounts'] });
      toast({
        title: "Discount configuration deleted",
        description: "Customer type discount has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertCustomerTypeDiscount) => {
    if (editingDiscount) {
      updateMutation.mutate({ id: editingDiscount.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (discount: CustomerTypeDiscount) => {
    setEditingDiscount(discount);
    form.reset({
      customerType: discount.customerType as "retail" | "wholesale" | "vip" | "corporate",
      discountPercentage: parseFloat(discount.discountPercentage),
      isActive: discount.isActive,
      description: discount.description || '',
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this discount configuration?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setIsCreateOpen(false);
      setEditingDiscount(null);
      form.reset();
    }
  };

  const getCustomerTypeBadge = (type: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "outline", label: string }> = {
      retail: { variant: "default", label: "Retail" },
      wholesale: { variant: "secondary", label: "Wholesale" },
      vip: { variant: "outline", label: "VIP" },
      corporate: { variant: "default", label: "Corporate" },
    };
    const config = variants[type] || { variant: "default" as const, label: type };
    return <Badge variant={config.variant} data-testid={`badge-customer-type-${type}`}>{config.label}</Badge>;
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customer Type Discounts</h1>
          <p className="text-muted-foreground mt-1">
            Configure discount percentages for each customer type
          </p>
        </div>
        <Dialog open={isCreateOpen || !!editingDiscount} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-discount">
              <Plus className="h-4 w-4 mr-2" />
              Add Discount
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingDiscount ? 'Edit Discount Configuration' : 'Create Discount Configuration'}
              </DialogTitle>
              <DialogDescription>
                Set the discount percentage for a customer type
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="customerType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Type</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                        disabled={!!editingDiscount}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-customer-type">
                            <SelectValue placeholder="Select customer type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="retail">Retail</SelectItem>
                          <SelectItem value="wholesale">Wholesale</SelectItem>
                          <SelectItem value="vip">VIP</SelectItem>
                          <SelectItem value="corporate">Corporate</SelectItem>
                        </SelectContent>
                      </Select>
                      {editingDiscount && (
                        <FormDescription>
                          Customer type cannot be changed after creation
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="discountPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount Percentage</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            placeholder="0"
                            {...field}
                            onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-discount-percentage"
                            className="pr-8"
                          />
                          <Percent className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        </div>
                      </FormControl>
                      <FormDescription>
                        Enter a value between 0 and 100
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active Status</FormLabel>
                        <FormDescription>
                          Enable or disable this discount configuration
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-is-active"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add notes about this discount tier..."
                          {...field}
                          value={field.value || ''}
                          data-testid="input-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDialogClose(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-submit"
                  >
                    {editingDiscount ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Discount Configurations</CardTitle>
          <CardDescription>
            {discounts.length} customer type discount{discounts.length !== 1 ? 's' : ''} configured
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : discounts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No discount configurations yet. Create one to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer Type</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {discounts.map((discount) => (
                  <TableRow key={discount.id} data-testid={`row-discount-${discount.customerType}`}>
                    <TableCell>{getCustomerTypeBadge(discount.customerType)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 font-mono font-semibold">
                        {parseFloat(discount.discountPercentage).toFixed(2)}%
                      </div>
                    </TableCell>
                    <TableCell>
                      {discount.isActive ? (
                        <Badge variant="default" className="bg-green-600" data-testid={`badge-status-active-${discount.customerType}`}>
                          <ToggleRight className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" data-testid={`badge-status-inactive-${discount.customerType}`}>
                          <ToggleLeft className="h-3 w-3 mr-1" />
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {discount.description || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(discount.updatedAt), 'MMM d, yyyy HH:mm')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(discount)}
                          data-testid={`button-edit-${discount.customerType}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(discount.id)}
                          data-testid={`button-delete-${discount.customerType}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
