import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Search } from "lucide-react";
import type { UserCoupon } from "@shared/schema";
import { format } from "date-fns";

export default function UserCoupons() {
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  
  const { data: coupons, isLoading } = useQuery<UserCoupon[]>({
    queryKey: ['/api/user-coupons'],
  });

  // Filter by status first, then by search
  const statusFilteredCoupons = selectedStatus === 'all' 
    ? coupons 
    : coupons?.filter(c => c.status === selectedStatus);

  const filteredCoupons = statusFilteredCoupons?.filter(coupon => 
    coupon.userId.toLowerCase().includes(search.toLowerCase()) ||
    coupon.templateId.toLowerCase().includes(search.toLowerCase())
  );

  // Calculate counts for each status
  const couponCounts = {
    all: coupons?.length || 0,
    unused: coupons?.filter(c => c.status === 'unused').length || 0,
    used: coupons?.filter(c => c.status === 'used').length || 0,
    expired: coupons?.filter(c => c.status === 'expired').length || 0,
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading user coupons...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-4xl font-bold">User Coupons</h1>
        <p className="text-muted-foreground mt-2">
          View and manage coupons claimed by users
        </p>
      </div>

      <Tabs value={selectedStatus} onValueChange={setSelectedStatus}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all">
            All ({couponCounts.all})
          </TabsTrigger>
          <TabsTrigger value="unused" data-testid="tab-unused">
            Unused ({couponCounts.unused})
          </TabsTrigger>
          <TabsTrigger value="used" data-testid="tab-used">
            Used ({couponCounts.used})
          </TabsTrigger>
          <TabsTrigger value="expired" data-testid="tab-expired">
            Expired ({couponCounts.expired})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={selectedStatus} className="mt-6">
          <Card className="p-6">
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by user ID or template ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-coupons"
                />
              </div>
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Coupon ID</TableHead>
                    <TableHead>User ID</TableHead>
                    <TableHead>Template ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Claimed At</TableHead>
                    <TableHead>Valid From</TableHead>
                    <TableHead>Valid Until</TableHead>
                    <TableHead>Discount Applied</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCoupons && filteredCoupons.length > 0 ? (
                    filteredCoupons.map((coupon) => (
                      <TableRow key={coupon.id} className="hover-elevate" data-testid={`row-coupon-${coupon.id}`}>
                        <TableCell className="font-mono text-sm">{coupon.id}</TableCell>
                        <TableCell className="font-mono text-sm">{coupon.userId}</TableCell>
                        <TableCell className="font-mono text-sm">{coupon.templateId}</TableCell>
                        <TableCell>
                          <StatusBadge status={coupon.status as any} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(coupon.claimedAt), 'MMM d, yyyy HH:mm')}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(coupon.validFrom), 'MMM d, yyyy HH:mm')}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(coupon.validUntil), 'MMM d, yyyy HH:mm')}
                        </TableCell>
                        <TableCell className="font-mono">
                          {coupon.discountApplied ? `$${coupon.discountApplied}` : '-'}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                        {search ? 'No coupons match your search.' : 'No user coupons found.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
