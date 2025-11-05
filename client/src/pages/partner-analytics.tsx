import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Users, DollarSign, MousePointerClick, Target, Calendar, Download } from "lucide-react";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, FunnelChart, Funnel, LabelList } from "recharts";
import { useState, useMemo } from "react";
import { format, subDays } from "date-fns";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  trend?: 'up' | 'down';
}

function MetricCard({ title, value, change, icon, trend }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={`metric-${title.toLowerCase().replace(/\s+/g, '-')}`}>{value}</div>
        {change !== undefined && (
          <div className="flex items-center text-xs text-muted-foreground mt-1">
            {trend === 'up' ? (
              <TrendingUp className="mr-1 h-3 w-3 text-green-500" />
            ) : (
              <TrendingDown className="mr-1 h-3 w-3 text-red-500" />
            )}
            <span className={trend === 'up' ? 'text-green-500' : 'text-red-500'}>
              {Math.abs(change)}%
            </span>
            <span className="ml-1">vs last period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function PartnerAnalytics() {
  const [dateRange, setDateRange] = useState<string>("30");
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const startDate = useMemo(() => {
    return new Date(Date.now() - parseInt(dateRange) * 24 * 60 * 60 * 1000).toISOString();
  }, [dateRange]);
  
  const endDate = useMemo(() => {
    return new Date().toISOString();
  }, [dateRange]);

  const { data: funnel, isLoading: funnelLoading } = useQuery({
    queryKey: ['/api/partner/analytics/funnel', startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate: startDate,
        endDate: endDate
      });
      const res = await fetch(`/api/partner/analytics/funnel?${params}`);
      if (!res.ok) throw new Error('Failed to fetch funnel');
      return res.json();
    }
  });

  const { data: trafficSources, isLoading: trafficLoading } = useQuery({
    queryKey: ['/api/partner/analytics/traffic-sources', startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate: startDate,
        endDate: endDate
      });
      const res = await fetch(`/api/partner/analytics/traffic-sources?${params}`);
      if (!res.ok) throw new Error('Failed to fetch traffic sources');
      return res.json();
    }
  });

  const { data: redemptionPatterns, isLoading: patternsLoading } = useQuery({
    queryKey: ['/api/partner/analytics/redemption-patterns', startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate: startDate,
        endDate: endDate
      });
      const res = await fetch(`/api/partner/analytics/redemption-patterns?${params}`);
      if (!res.ok) throw new Error('Failed to fetch redemption patterns');
      return res.json();
    }
  });

  const { data: benchmark, isLoading: benchmarkLoading } = useQuery<{
    myConversionRate?: number;
    categoryAvgConversionRate?: number;
    myRevenue?: number;
    categoryAvgRevenue?: number;
  }>({
    queryKey: ['/api/partner/analytics/benchmark'],
  });

  const { data: customerInsights, isLoading: insightsLoading } = useQuery<{
    averageOrderValue?: number;
    repeatCustomerRate?: number;
    totalCustomers?: number;
  }>({
    queryKey: ['/api/partner/analytics/customer-insights', startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate: startDate,
        endDate: endDate
      });
      const res = await fetch(`/api/partner/analytics/customer-insights?${params}`);
      if (!res.ok) throw new Error('Failed to fetch customer insights');
      return res.json();
    }
  });

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['/api/partner/analytics/revenue', period, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        period,
        startDate: startDate,
        endDate: endDate
      });
      const res = await fetch(`/api/partner/analytics/revenue?${params}`);
      if (!res.ok) throw new Error('Failed to fetch revenue');
      return res.json();
    }
  });

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', '#8884d8', '#82ca9d', '#ffc658'];

  const exportData = () => {
    const data = {
      funnel,
      trafficSources,
      redemptionPatterns,
      benchmark,
      customerInsights,
      revenueData,
      dateRange: { start: startDate, end: endDate }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Track your business performance and insights</p>
        </div>
        <div className="flex gap-2">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[180px]" data-testid="select-date-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={exportData} data-testid="button-export-data">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {revenueLoading ? (
          <Skeleton className="h-[120px]" />
        ) : (
          <MetricCard
            title="Total Revenue"
            value={`$${revenueData?.reduce((sum: number, item: any) => sum + item.revenue, 0).toFixed(2) || '0.00'}`}
            change={12.5}
            trend="up"
            icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
          />
        )}
        
        {funnelLoading ? (
          <Skeleton className="h-[120px]" />
        ) : (
          <MetricCard
            title="Conversions"
            value={funnel?.purchases || 0}
            change={8.3}
            trend="up"
            icon={<Target className="h-4 w-4 text-muted-foreground" />}
          />
        )}

        {trafficLoading ? (
          <Skeleton className="h-[120px]" />
        ) : (
          <MetricCard
            title="Total Visitors"
            value={trafficSources?.reduce((sum: number, item: any) => sum + item.visits, 0) || 0}
            change={-2.1}
            trend="down"
            icon={<Users className="h-4 w-4 text-muted-foreground" />}
          />
        )}

        {funnelLoading ? (
          <Skeleton className="h-[120px]" />
        ) : (
          <MetricCard
            title="Redemption Rate"
            value={`${funnel?.redemptionRate?.toFixed(1) || 0}%`}
            change={5.2}
            trend="up"
            icon={<MousePointerClick className="h-4 w-4 text-muted-foreground" />}
          />
        )}
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="traffic" data-testid="tab-traffic">Traffic</TabsTrigger>
          <TabsTrigger value="customers" data-testid="tab-customers">Customers</TabsTrigger>
          <TabsTrigger value="benchmark" data-testid="tab-benchmark">Benchmarks</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Trends</CardTitle>
                <CardDescription>
                  <Select value={period} onValueChange={(v) => setPeriod(v as any)}>
                    <SelectTrigger className="w-[120px]" data-testid="select-revenue-period">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </CardDescription>
              </CardHeader>
              <CardContent>
                {revenueLoading ? (
                  <Skeleton className="h-[300px]" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={revenueData || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Conversion Funnel</CardTitle>
                <CardDescription>User journey from view to purchase</CardDescription>
              </CardHeader>
              <CardContent>
                {funnelLoading ? (
                  <Skeleton className="h-[300px]" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart 
                      data={funnel ? [
                        { stage: 'Views', count: funnel.views },
                        { stage: 'Clicks', count: funnel.clicks },
                        { stage: 'Purchases', count: funnel.purchases },
                        { stage: 'Redemptions', count: funnel.redemptions }
                      ] : []} 
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="stage" type="category" width={100} />
                      <Tooltip />
                      <Bar dataKey="count" fill="hsl(var(--primary))">
                        <LabelList dataKey="count" position="right" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Redemption Patterns</CardTitle>
              <CardDescription>Daily redemption activity</CardDescription>
            </CardHeader>
            <CardContent>
              {patternsLoading ? (
                <Skeleton className="h-[300px]" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={redemptionPatterns || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickFormatter={(date) => format(new Date(date), 'MMM dd')} />
                    <YAxis />
                    <Tooltip labelFormatter={(date) => format(new Date(date), 'MMM dd, yyyy')} />
                    <Legend />
                    <Line type="monotone" dataKey="count" name="Redemptions" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="traffic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Traffic Sources</CardTitle>
              <CardDescription>Where your visitors come from</CardDescription>
            </CardHeader>
            <CardContent>
              {trafficLoading ? (
                <Skeleton className="h-[400px]" />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={trafficSources || []}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="hsl(var(--primary))"
                        dataKey="visits"
                      >
                        {(trafficSources || []).map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2">
                    {(trafficSources || []).map((source: any, index: number) => (
                      <div key={source.source} className="flex items-center justify-between p-3 border rounded-md">
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                          <span className="font-medium">{source.source}</span>
                        </div>
                        <Badge variant="secondary">{source.visits} visits</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Insights</CardTitle>
              <CardDescription>Demographics and behavior patterns</CardDescription>
            </CardHeader>
            <CardContent>
              {insightsLoading ? (
                <Skeleton className="h-[300px]" />
              ) : customerInsights ? (
                <div className="grid gap-6 md:grid-cols-3">
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Average Order Value</h4>
                    <p className="text-3xl font-bold">${customerInsights.averageOrderValue?.toFixed(2) || '0.00'}</p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Repeat Customer Rate</h4>
                    <p className="text-3xl font-bold">{customerInsights.repeatCustomerRate?.toFixed(1) || 0}%</p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Total Customers</h4>
                    <p className="text-3xl font-bold">{customerInsights.totalCustomers || 0}</p>
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground">No customer data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="benchmark" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Benchmarks</CardTitle>
              <CardDescription>How you compare to similar businesses</CardDescription>
            </CardHeader>
            <CardContent>
              {benchmarkLoading ? (
                <Skeleton className="h-[300px]" />
              ) : benchmark ? (
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Your Conversion Rate</span>
                        <span className="text-2xl font-bold">{benchmark.myConversionRate?.toFixed(2) || 0}%</span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>Category Average</span>
                        <span>{benchmark.categoryAvgConversionRate?.toFixed(2) || 0}%</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Your Revenue</span>
                        <span className="text-2xl font-bold">${benchmark.myRevenue?.toFixed(2) || '0.00'}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>Category Average</span>
                        <span>${benchmark.categoryAvgRevenue?.toFixed(2) || '0.00'}</span>
                      </div>
                    </div>
                  </div>
                  {benchmark.myConversionRate && benchmark.categoryAvgConversionRate && (
                    <div className="space-y-2">
                      {benchmark.myConversionRate > benchmark.categoryAvgConversionRate ? (
                        <Badge className="bg-green-500">
                          <TrendingUp className="mr-1 h-3 w-3" />
                          {((benchmark.myConversionRate - benchmark.categoryAvgConversionRate) / benchmark.categoryAvgConversionRate * 100).toFixed(1)}% above average
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <TrendingDown className="mr-1 h-3 w-3" />
                          {((benchmark.categoryAvgConversionRate - benchmark.myConversionRate) / benchmark.categoryAvgConversionRate * 100).toFixed(1)}% below average
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-center text-muted-foreground">No benchmark data available yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
