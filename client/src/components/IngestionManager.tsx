import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { PlayCircle, RefreshCw, Database, CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react';

interface IngestionStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

interface WorkerStatus {
  isRunning: boolean;
  stats: {
    jobsProcessed: number;
    placesFound: number;
    errors: number;
  };
}

interface PromotionStats {
  totalResults: number;
  pending: number;
  imported: number;
  skipped: number;
  duplicate: number;
}

export function IngestionManager() {
  const { toast } = useToast();
  const [maxJobs, setMaxJobs] = useState<number>(5);

  // Fetch ingestion stats
  const { data: stats, isLoading: statsLoading } = useQuery<IngestionStats>({
    queryKey: ['/api/admin/ingestion/stats'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Fetch worker status
  const { data: workerStatus, isLoading: workerLoading } = useQuery<WorkerStatus>({
    queryKey: ['/api/admin/ingestion/worker-status'],
    refetchInterval: 2000, // Refresh every 2 seconds
  });

  // Fetch promotion stats
  const { data: promotionStats } = useQuery<PromotionStats>({
    queryKey: ['/api/admin/promotion/stats'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Create tables mutation
  const createTablesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/database/create-ingestion-tables', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to create tables');
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.alreadyExists ? 'Tables Already Exist' : 'Success',
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ingestion/stats'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/ingestion/stats'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Initialize jobs mutation
  const initializeJobsMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/ingestion/initialize-jobs', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to initialize jobs');
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Jobs Initialized',
        description: `Created ${data.summary.created} jobs, skipped ${data.summary.skipped} duplicates`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ingestion/stats'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/ingestion/stats'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Start worker mutation
  const startWorkerMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/ingestion/start-worker', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maxJobs }),
      });
      if (!response.ok) throw new Error('Failed to start worker');
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Worker Started',
        description: `Processing up to ${maxJobs} jobs`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ingestion/worker-status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ingestion/stats'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/ingestion/worker-status'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/ingestion/stats'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Retry failed mutation
  const retryFailedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/ingestion/retry-failed', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to retry failed jobs');
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Retrying Failed Jobs',
        description: 'Worker started to retry failed jobs',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ingestion/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/ingestion/worker-status'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/ingestion/stats'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/ingestion/worker-status'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Promote all pending results mutation
  const promoteAllMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/promotion/promote-all', {
        method: 'POST',
        credentials: 'include',
      });
      if (response.status === 409) {
        const data = await response.json();
        throw new Error(data.details || 'Promotion already in progress');
      }
      if (!response.ok) throw new Error('Failed to start promotion');
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Promotion Started',
        description: 'Converting ingestion results to live activities in background',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/promotion/stats'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/promotion/stats'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Promotion In Progress',
        description: error.message,
        variant: 'default',
      });
    },
  });

  // Promote batch mutation
  const promoteBatchMutation = useMutation({
    mutationFn: async (limit: number) => {
      const response = await fetch('/api/admin/promotion/promote-batch', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit }),
      });
      if (response.status === 409) {
        const data = await response.json();
        throw new Error(data.details || 'Promotion already in progress');
      }
      if (!response.ok) throw new Error('Failed to promote batch');
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Batch Promoted',
        description: `Imported ${data.stats.imported} activities, skipped ${data.stats.skipped}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/promotion/stats'] });
      queryClient.refetchQueries({ queryKey: ['/api/admin/promotion/stats'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Promotion In Progress',
        description: error.message,
        variant: 'default',
      });
    },
  });

  const completionPercent = stats?.total ? Math.round((stats.completed / stats.total) * 100) : 0;
  const isWorkerRunning = workerStatus?.isRunning || false;

  return (
    <div className="space-y-6">
      {/* Setup Section */}
      <Card data-testid="card-ingestion-setup">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Setup
          </CardTitle>
          <CardDescription>
            Initialize database tables and create ingestion jobs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button
              onClick={() => createTablesMutation.mutate()}
              disabled={createTablesMutation.isPending}
              variant="outline"
              data-testid="button-create-tables"
            >
              {createTablesMutation.isPending ? 'Creating...' : '1. Create Tables'}
            </Button>
            <Button
              onClick={() => initializeJobsMutation.mutate()}
              disabled={initializeJobsMutation.isPending}
              variant="outline"
              data-testid="button-initialize-jobs"
            >
              {initializeJobsMutation.isPending ? 'Initializing...' : '2. Initialize Jobs'}
            </Button>
          </div>
          <Alert>
            <AlertDescription className="text-sm">
              Step 1: Create database tables for tracking ingestion jobs<br />
              Step 2: Create 300 jobs (50 cities × 6 categories) for batch import
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Stats Section */}
      {stats && (
        <Card data-testid="card-ingestion-stats">
          <CardHeader>
            <CardTitle>Job Statistics</CardTitle>
            <CardDescription>
              Progress across all 300 ingestion jobs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Overall Progress</span>
                <span className="font-medium">{completionPercent}%</span>
              </div>
              <Progress value={completionPercent} data-testid="progress-ingestion" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="space-y-1">
                <div className="text-2xl font-bold" data-testid="stat-total">{stats.total}</div>
                <div className="text-xs text-muted-foreground">Total Jobs</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-blue-600 flex items-center gap-1" data-testid="stat-pending">
                  <Clock className="w-4 h-4" />
                  {stats.pending}
                </div>
                <div className="text-xs text-muted-foreground">Pending</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-yellow-600 flex items-center gap-1" data-testid="stat-processing">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {stats.processing}
                </div>
                <div className="text-xs text-muted-foreground">Processing</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-green-600 flex items-center gap-1" data-testid="stat-completed">
                  <CheckCircle2 className="w-4 h-4" />
                  {stats.completed}
                </div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-red-600 flex items-center gap-1" data-testid="stat-failed">
                  <XCircle className="w-4 h-4" />
                  {stats.failed}
                </div>
                <div className="text-xs text-muted-foreground">Failed</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Worker Control Section */}
      <Card data-testid="card-worker-control">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isWorkerRunning ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-yellow-600" />
                Worker Running
              </>
            ) : (
              <>
                <PlayCircle className="w-5 h-5" />
                Worker Control
              </>
            )}
          </CardTitle>
          <CardDescription>
            Start the background worker to process pending jobs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isWorkerRunning && workerStatus && (
            <Alert>
              <AlertDescription>
                <div className="space-y-2">
                  <div className="font-medium">Current Session Stats:</div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="font-semibold">{workerStatus.stats.jobsProcessed}</div>
                      <div className="text-muted-foreground">Jobs Processed</div>
                    </div>
                    <div>
                      <div className="font-semibold">{workerStatus.stats.placesFound}</div>
                      <div className="text-muted-foreground">Places Found</div>
                    </div>
                    <div>
                      <div className="font-semibold">{workerStatus.stats.errors}</div>
                      <div className="text-muted-foreground">Errors</div>
                    </div>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm text-muted-foreground mb-2 block">
                Max Jobs Per Run
              </label>
              <input
                type="number"
                min="1"
                max="300"
                value={maxJobs}
                onChange={(e) => setMaxJobs(parseInt(e.target.value) || 5)}
                disabled={isWorkerRunning}
                className="w-24 px-3 py-2 border rounded-md"
                data-testid="input-max-jobs"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => startWorkerMutation.mutate()}
              disabled={isWorkerRunning || startWorkerMutation.isPending || !stats?.pending}
              data-testid="button-start-worker"
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Start Worker
            </Button>
            {stats && stats.failed > 0 && (
              <Button
                onClick={() => retryFailedMutation.mutate()}
                disabled={isWorkerRunning || retryFailedMutation.isPending}
                variant="outline"
                data-testid="button-retry-failed"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Retry Failed ({stats.failed})
              </Button>
            )}
          </div>

          <Alert>
            <AlertDescription className="text-sm">
              The worker processes jobs one at a time to respect Google Places API rate limits (2 requests/second).
              Each job fetches ~10 search queries for a city/category combination.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Promotion Section */}
      {promotionStats && (
        <Card data-testid="card-promotion">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Promotion to Live Activities
            </CardTitle>
            <CardDescription>
              Convert collected Google Places data into live activities on your site
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="space-y-1">
                <div className="text-2xl font-bold" data-testid="promotion-stat-total">{promotionStats.totalResults}</div>
                <div className="text-xs text-muted-foreground">Total Places</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-blue-600" data-testid="promotion-stat-pending">{promotionStats.pending}</div>
                <div className="text-xs text-muted-foreground">Pending</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-green-600" data-testid="promotion-stat-imported">{promotionStats.imported}</div>
                <div className="text-xs text-muted-foreground">Imported</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-yellow-600" data-testid="promotion-stat-skipped">{promotionStats.skipped}</div>
                <div className="text-xs text-muted-foreground">Skipped</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-gray-600" data-testid="promotion-stat-duplicate">{promotionStats.duplicate}</div>
                <div className="text-xs text-muted-foreground">Duplicates</div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => promoteAllMutation.mutate()}
                disabled={promoteAllMutation.isPending || !promotionStats.pending}
                variant="default"
                data-testid="button-promote-all"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                {promoteAllMutation.isPending ? 'Promoting...' : `Promote All (${promotionStats.pending})`}
              </Button>
              {promotionStats.pending > 0 && (
                <Button
                  onClick={() => promoteBatchMutation.mutate(50)}
                  disabled={promoteBatchMutation.isPending}
                  variant="outline"
                  data-testid="button-promote-batch"
                >
                  Promote Batch (50)
                </Button>
              )}
            </div>

            <Alert>
              <AlertDescription className="text-sm">
                Promotion converts Google Places data to live activities: {promotionStats.imported} already live, {promotionStats.pending} ready to import.
                Activities will appear immediately on your public site.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
