import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation, useRoute } from "wouter";
import { ArrowLeft, ArrowRight, Check, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { insertCouponTemplateSchema, type InsertCouponTemplate, type CouponTemplate } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const steps = [
  { id: 1, name: 'Basic Info', description: 'Template name and type' },
  { id: 2, name: 'Benefit Rules', description: 'Discount configuration' },
  { id: 3, name: 'Restrictions', description: 'Usage rules and stacking' },
  { id: 4, name: 'Validity', description: 'Time period settings' },
  { id: 5, name: 'Stock & Budget', description: 'Inventory and limits' },
];

export default function EditTemplate() {
  const [, params] = useRoute('/templates/:id/edit');
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const { toast } = useToast();

  const { data: template, isLoading } = useQuery<CouponTemplate>({
    queryKey: ['/api/templates', params?.id],
    enabled: !!params?.id,
  });

  const form = useForm<InsertCouponTemplate>({
    resolver: zodResolver(insertCouponTemplateSchema),
    defaultValues: {
      displayName: '',
      type: 'full-reduction',
      status: 'inactive',
      stackingRule: 'no-stacking',
      issuerType: 'platform',
      validityType: 'fixed-time',
      stockAlertThreshold: 10,
    },
  });

  // Pre-populate form when template data loads
  useEffect(() => {
    if (template) {
      form.reset({
        displayName: template.displayName,
        type: template.type as any,
        status: template.status as any,
        stackingRule: template.stackingRule as any,
        issuerType: template.issuerType as any,
        validityType: template.validityType as any,
        thresholdAmount: template.thresholdAmount || undefined,
        reductionAmount: template.reductionAmount || undefined,
        discountRate: template.discountRate || undefined,
        maxDiscountAmount: template.maxDiscountAmount || undefined,
        faceValue: template.faceValue || undefined,
        fixedStartTime: template.fixedStartTime || undefined,
        fixedEndTime: template.fixedEndTime || undefined,
        validDays: template.validDays || undefined,
        totalStock: template.totalStock,
        stockAlertThreshold: template.stockAlertThreshold || 10,
      });
    }
  }, [template, form]);

  const updateMutation = useMutation({
    mutationFn: (data: Partial<InsertCouponTemplate>) => 
      apiRequest('PATCH', `/api/templates/${params?.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/templates', params?.id] });
      toast({
        title: "Template updated",
        description: "Coupon template has been updated successfully.",
      });
      setLocation('/');
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertCouponTemplate) => {
    updateMutation.mutate(data);
  };

  const watchType = form.watch('type');
  const watchTotalStock = form.watch('totalStock');
  const watchFaceValue = form.watch('faceValue');
  const watchMaxDiscount = form.watch('maxDiscountAmount');

  // Calculate max budget
  const maxBudget = watchTotalStock * (
    watchType === 'full-reduction' ? Number(form.watch('reductionAmount') || 0) :
    watchType === 'discount' ? Number(watchMaxDiscount || 0) :
    Number(watchFaceValue || 0)
  );

  const budgetWarning = maxBudget > 100000;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading template...</div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <h2 className="text-2xl font-bold mb-2">Template Not Found</h2>
        <p className="text-muted-foreground mb-4">The template you're looking for doesn't exist.</p>
        <Button onClick={() => setLocation('/')}>Return to Templates</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation('/')} data-testid="button-back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Edit Coupon Template</h1>
          <p className="text-muted-foreground mt-2">
            Update template configuration: {template.displayName} ({template.code})
          </p>
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-between">
        {steps.map((step, idx) => (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors ${
                currentStep >= step.id 
                  ? 'border-primary bg-primary text-primary-foreground' 
                  : 'border-muted bg-background text-muted-foreground'
              }`}>
                {currentStep > step.id ? <Check className="h-5 w-5" /> : step.id}
              </div>
              <div className="mt-2 text-center">
                <div className="text-sm font-medium">{step.name}</div>
                <div className="text-xs text-muted-foreground hidden md:block">{step.description}</div>
              </div>
            </div>
            {idx < steps.length - 1 && (
              <div className={`h-0.5 w-12 md:w-24 mx-2 mb-8 ${
                currentStep > step.id ? 'bg-primary' : 'bg-muted'
              }`} />
            )}
          </div>
        ))}
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card className="p-6">
          {/* Step 1: Basic Info */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  {...form.register('displayName')}
                  placeholder="e.g., Summer Sale 20% Off"
                  maxLength={20}
                  data-testid="input-display-name"
                />
                <p className="text-xs text-muted-foreground">
                  Up to 20 characters. This is what users will see.
                </p>
                {form.formState.errors.displayName && (
                  <p className="text-xs text-destructive">{form.formState.errors.displayName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Coupon Type</Label>
                <Select
                  value={form.watch('type')}
                  onValueChange={(value) => form.setValue('type', value as any)}
                >
                  <SelectTrigger id="type" data-testid="select-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full-reduction">Full Reduction (Spend $X, Get $Y off)</SelectItem>
                    <SelectItem value="discount">Discount (% off with cap)</SelectItem>
                    <SelectItem value="free-shipping">Free Shipping</SelectItem>
                    <SelectItem value="no-threshold">No Threshold (Direct value)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Step 2: Benefit Rules */}
          {currentStep === 2 && (
            <div className="space-y-6">
              {watchType === 'full-reduction' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="thresholdAmount">Threshold Amount ($)</Label>
                    <Input
                      id="thresholdAmount"
                      type="number"
                      step="0.01"
                      {...form.register('thresholdAmount')}
                      placeholder="100.00"
                      data-testid="input-threshold-amount"
                    />
                    <p className="text-xs text-muted-foreground">Minimum order amount to qualify</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reductionAmount">Reduction Amount ($)</Label>
                    <Input
                      id="reductionAmount"
                      type="number"
                      step="0.01"
                      {...form.register('reductionAmount')}
                      placeholder="20.00"
                      data-testid="input-reduction-amount"
                    />
                    <p className="text-xs text-muted-foreground">Amount to deduct from order</p>
                  </div>
                </>
              )}

              {watchType === 'discount' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="discountRate">Discount Rate (%)</Label>
                    <Input
                      id="discountRate"
                      type="number"
                      step="0.01"
                      {...form.register('discountRate')}
                      placeholder="20"
                      data-testid="input-discount-rate"
                    />
                    <p className="text-xs text-muted-foreground">Percentage off the order</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxDiscountAmount">Maximum Discount ($)</Label>
                    <Input
                      id="maxDiscountAmount"
                      type="number"
                      step="0.01"
                      {...form.register('maxDiscountAmount')}
                      placeholder="50.00"
                      data-testid="input-max-discount-amount"
                    />
                    <p className="text-xs text-muted-foreground">Cap on discount amount</p>
                  </div>
                </>
              )}

              {(watchType === 'free-shipping' || watchType === 'no-threshold') && (
                <div className="space-y-2">
                  <Label htmlFor="faceValue">Face Value ($)</Label>
                  <Input
                    id="faceValue"
                    type="number"
                    step="0.01"
                    {...form.register('faceValue')}
                    placeholder="10.00"
                    data-testid="input-face-value"
                  />
                  <p className="text-xs text-muted-foreground">
                    {watchType === 'free-shipping' ? 'Maximum shipping discount' : 'Direct discount value'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Restrictions */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Issuer Type</Label>
                <RadioGroup
                  value={form.watch('issuerType')}
                  onValueChange={(value) => form.setValue('issuerType', value as any)}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="platform" id="platform" data-testid="radio-issuer-platform" />
                    <Label htmlFor="platform" className="font-normal">Platform Coupon</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="store" id="store" data-testid="radio-issuer-store" />
                    <Label htmlFor="store" className="font-normal">Store Coupon</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>Stacking Rules</Label>
                <RadioGroup
                  value={form.watch('stackingRule')}
                  onValueChange={(value) => form.setValue('stackingRule', value as any)}
                >
                  <Card className="p-4 hover-elevate cursor-pointer">
                    <div className="flex items-start space-x-2">
                      <RadioGroupItem value="no-stacking" id="no-stacking" data-testid="radio-stacking-none" />
                      <div className="flex-1">
                        <Label htmlFor="no-stacking" className="font-medium cursor-pointer">No Stacking</Label>
                        <p className="text-sm text-muted-foreground">Cannot be used with other coupons</p>
                      </div>
                    </div>
                  </Card>
                  <Card className="p-4 hover-elevate cursor-pointer">
                    <div className="flex items-start space-x-2">
                      <RadioGroupItem value="stack-with-flash-sales" id="flash" data-testid="radio-stacking-flash" />
                      <div className="flex-1">
                        <Label htmlFor="flash" className="font-medium cursor-pointer">Stack with Flash Sales</Label>
                        <p className="text-sm text-muted-foreground">Can only combine with flash sale promotions</p>
                      </div>
                    </div>
                  </Card>
                  <Card className="p-4 hover-elevate cursor-pointer">
                    <div className="flex items-start space-x-2">
                      <RadioGroupItem value="stack-with-all" id="all" data-testid="radio-stacking-all" />
                      <div className="flex-1">
                        <Label htmlFor="all" className="font-medium cursor-pointer">Stack with All Promotions</Label>
                        <p className="text-sm text-muted-foreground">Can be combined with any promotion</p>
                      </div>
                    </div>
                  </Card>
                </RadioGroup>
              </div>
            </div>
          )}

          {/* Step 4: Validity */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Validity Period Type</Label>
                <Select
                  value={form.watch('validityType')}
                  onValueChange={(value) => form.setValue('validityType', value as any)}
                >
                  <SelectTrigger data-testid="select-validity-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed-time">Fixed Time (UTC+8)</SelectItem>
                    <SelectItem value="days-after-claim">X Days After Claim</SelectItem>
                    <SelectItem value="days-from-next-day">Valid from Next Day for X Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {form.watch('validityType') === 'fixed-time' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fixedStartTime">Start Time (UTC+8)</Label>
                    <Input
                      id="fixedStartTime"
                      type="datetime-local"
                      {...form.register('fixedStartTime')}
                      data-testid="input-fixed-start"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fixedEndTime">End Time (UTC+8)</Label>
                    <Input
                      id="fixedEndTime"
                      type="datetime-local"
                      {...form.register('fixedEndTime')}
                      data-testid="input-fixed-end"
                    />
                  </div>
                </>
              )}

              {(form.watch('validityType') === 'days-after-claim' || 
                form.watch('validityType') === 'days-from-next-day') && (
                <div className="space-y-2">
                  <Label htmlFor="validDays">Valid Days</Label>
                  <Input
                    id="validDays"
                    type="number"
                    {...form.register('validDays', { valueAsNumber: true })}
                    placeholder="7"
                    data-testid="input-valid-days"
                  />
                  <p className="text-xs text-muted-foreground">
                    {form.watch('validityType') === 'days-after-claim' 
                      ? 'Coupon valid for X days from claim timestamp'
                      : 'Coupon valid starting next day for X days'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 5: Stock & Budget */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="totalStock">Total Stock</Label>
                <Input
                  id="totalStock"
                  type="number"
                  {...form.register('totalStock', { valueAsNumber: true })}
                  placeholder="1000"
                  data-testid="input-total-stock"
                />
                <p className="text-xs text-muted-foreground">Number of coupons to issue</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stockAlertThreshold">Stock Alert Threshold (%)</Label>
                <Input
                  id="stockAlertThreshold"
                  type="number"
                  {...form.register('stockAlertThreshold', { valueAsNumber: true })}
                  placeholder="10"
                  data-testid="input-alert-threshold"
                />
                <p className="text-xs text-muted-foreground">Alert when remaining stock falls below this percentage</p>
              </div>

              {budgetWarning && (
                <Alert className="border-warning bg-warning/10">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  <AlertDescription className="text-warning">
                    <strong>Budget Warning:</strong> Maximum potential cost is ${maxBudget.toLocaleString()}. 
                    Please confirm this budget is acceptable.
                  </AlertDescription>
                </Alert>
              )}

              <Card className="p-4 bg-muted/50">
                <div className="space-y-2">
                  <h3 className="font-semibold">Budget Calculation</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Total Stock</p>
                      <p className="font-mono">{watchTotalStock || 0}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Max Discount per Coupon</p>
                      <p className="font-mono">
                        ${watchType === 'full-reduction' ? (form.watch('reductionAmount') || 0) :
                          watchType === 'discount' ? (watchMaxDiscount || 0) :
                          (watchFaceValue || 0)}
                      </p>
                    </div>
                    <div className="col-span-2 pt-2 border-t">
                      <p className="text-muted-foreground">Maximum Budget</p>
                      <p className="text-2xl font-bold">${maxBudget.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentStep(currentStep - 1)}
              disabled={currentStep === 1}
              data-testid="button-previous"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            
            {currentStep < 5 ? (
              <Button
                type="button"
                onClick={() => setCurrentStep(currentStep + 1)}
                data-testid="button-next"
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
                data-testid="button-submit"
              >
                {updateMutation.isPending ? 'Updating...' : 'Update Template'}
              </Button>
            )}
          </div>
        </Card>
      </form>
    </div>
  );
}
