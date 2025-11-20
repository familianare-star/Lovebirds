import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle2, Database, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface TableSchema {
  columnInfo: {
    column_name: string;
    data_type: string;
    character_maximum_length: number | null;
    is_nullable: string;
  } | null;
  expectedType: string;
  needsMigration: boolean;
}

interface SchemaCheckResult {
  success: boolean;
  prospectBusinesses: TableSchema;
  suggestions: TableSchema;
}

export function DatabaseDiagnostic() {
  const { toast } = useToast();
  const [showDetails, setShowDetails] = useState(false);

  const { data: schemaCheck, isLoading, refetch } = useQuery<SchemaCheckResult>({
    queryKey: ["/api/admin/database/schema-check"],
    enabled: showDetails,
  });

  const fixProspectsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/database/fix-image-url-column", {});
      return await response.json();
    },
    onSuccess: (data: any) => {
      if (data.alreadyFixed) {
        toast({
          title: "Already Fixed",
          description: "Prospect businesses schema is already up to date",
        });
      } else {
        toast({
          title: "Success!",
          description: "Prospect businesses schema updated successfully!",
        });
      }
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to fix prospects database: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const fixSuggestionsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/database/fix-suggestions-image-url", {});
      return await response.json();
    },
    onSuccess: (data: any) => {
      if (data.alreadyFixed) {
        toast({
          title: "Already Fixed",
          description: "Suggestions schema is already up to date",
        });
      } else {
        toast({
          title: "Success!",
          description: "Suggestions schema updated! Users can now submit photos from Google Places!",
        });
      }
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to fix suggestions database: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  if (!showDetails) {
    return (
      <Card className="p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="font-medium text-sm">Database Diagnostics</h3>
              <p className="text-xs text-muted-foreground">
                Check and fix database schema issues
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(true)}
            data-testid="button-show-database-diagnostics"
          >
            Check Status
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-medium">Database Schema Status</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(false)}
            data-testid="button-hide-database-diagnostics"
          >
            Hide
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Checking database schema...</span>
          </div>
        ) : schemaCheck ? (
          <div className="space-y-4">
            {/* Suggestions Table */}
            <div className="border-l-4 border-blue-500 pl-3">
              <h4 className="text-sm font-medium mb-2">Suggestions Table</h4>
              <div className="flex items-start gap-2">
                {schemaCheck.suggestions.needsMigration ? (
                  <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {schemaCheck.suggestions.needsMigration
                      ? "⚠️ Migration Needed"
                      : "✓ Schema Up to Date"}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant={schemaCheck.suggestions.needsMigration ? "destructive" : "default"}>
                      Current: {schemaCheck.suggestions.columnInfo?.data_type || "unknown"}
                      {schemaCheck.suggestions.columnInfo?.character_maximum_length && 
                        `(${schemaCheck.suggestions.columnInfo.character_maximum_length})`}
                    </Badge>
                    <span className="text-xs text-muted-foreground">→</span>
                    <Badge variant="outline">Expected: {schemaCheck.suggestions.expectedType}</Badge>
                  </div>
                </div>
              </div>

              {schemaCheck.suggestions.needsMigration && (
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground mb-2">
                    Users can't submit suggestions with Google Places photos. Fix it to allow long photo URLs.
                  </p>
                  <Button
                    onClick={() => fixSuggestionsMutation.mutate()}
                    disabled={fixSuggestionsMutation.isPending}
                    data-testid="button-fix-suggestions-schema"
                    className="w-full"
                    size="sm"
                  >
                    {fixSuggestionsMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Fixing Suggestions...
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4 mr-2" />
                        Fix Suggestions Table
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>

            {/* Prospect Businesses Table */}
            <div className="border-l-4 border-purple-500 pl-3">
              <h4 className="text-sm font-medium mb-2">Prospect Businesses Table</h4>
              <div className="flex items-start gap-2">
                {schemaCheck.prospectBusinesses.needsMigration ? (
                  <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {schemaCheck.prospectBusinesses.needsMigration
                      ? "⚠️ Migration Needed"
                      : "✓ Schema Up to Date"}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant={schemaCheck.prospectBusinesses.needsMigration ? "destructive" : "default"}>
                      Current: {schemaCheck.prospectBusinesses.columnInfo?.data_type || "unknown"}
                      {schemaCheck.prospectBusinesses.columnInfo?.character_maximum_length && 
                        `(${schemaCheck.prospectBusinesses.columnInfo.character_maximum_length})`}
                    </Badge>
                    <span className="text-xs text-muted-foreground">→</span>
                    <Badge variant="outline">Expected: {schemaCheck.prospectBusinesses.expectedType}</Badge>
                  </div>
                </div>
              </div>

              {schemaCheck.prospectBusinesses.needsMigration && (
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground mb-2">
                    Google Places photos won't work for prospect businesses. Fix it to allow long photo URLs.
                  </p>
                  <Button
                    onClick={() => fixProspectsMutation.mutate()}
                    disabled={fixProspectsMutation.isPending}
                    data-testid="button-fix-prospects-schema"
                    className="w-full"
                    size="sm"
                  >
                    {fixProspectsMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Fixing Prospects...
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4 mr-2" />
                        Fix Prospects Table
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
