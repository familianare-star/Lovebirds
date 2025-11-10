import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Search, UserX, UserCheck, Shield, ShieldOff, Building2, Trash2, User } from "lucide-react";
import type { UserWithStats } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<UserWithStats | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { data: users, isLoading } = useQuery<UserWithStats[]>({
    queryKey: ["/api/admin/users"],
  });

  const suspendMutation = useMutation({
    mutationFn: async ({ userId, action }: { userId: string; action: string }) => {
      return await apiRequest("PATCH", `/api/admin/users/${userId}/status`, { action });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Success", description: "User status updated" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Unauthorized", description: "You are logged out. Logging in again...", variant: "destructive" });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: error.message || "Failed to update user status", variant: "destructive" });
    },
  });

  const roleToggleMutation = useMutation({
    mutationFn: async ({ userId, role, value }: { userId: string; role: string; value: boolean }) => {
      return await apiRequest("PATCH", `/api/admin/users/${userId}/role`, { [role]: value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Success", description: "User role updated" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Unauthorized", description: "You are logged out. Logging in again...", variant: "destructive" });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: error.message || "Failed to update user role", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest("DELETE", `/api/admin/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Success", description: "User deleted successfully" });
      setDeleteDialogOpen(false);
      setSelectedUser(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Unauthorized", description: "You are logged out. Logging in again...", variant: "destructive" });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: error.message || "Failed to delete user", variant: "destructive" });
    },
  });

  if (!user || !user.isAdmin) {
    return (
      <div className="container mx-auto p-6">
        <Card className="p-6">
          <p>Access denied. Admin privileges required.</p>
        </Card>
      </div>
    );
  }

  const filteredUsers = users?.filter((u) => {
    const matchesSearch = 
      !searchTerm || 
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.lastName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = 
      roleFilter === "all" ||
      (roleFilter === "admin" && u.isAdmin) ||
      (roleFilter === "business" && u.isBusiness) ||
      (roleFilter === "regular" && !u.isAdmin && !u.isBusiness);
    
    const matchesStatus = 
      statusFilter === "all" ||
      (statusFilter === "active" && u.isActive && !u.suspendedAt) ||
      (statusFilter === "suspended" && u.suspendedAt) ||
      (statusFilter === "deactivated" && !u.isActive);
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleSuspendToggle = (userId: string, isSuspended: boolean) => {
    suspendMutation.mutate({ userId, action: isSuspended ? "unsuspend" : "suspend" });
  };

  const handleDeactivateToggle = (userId: string, isActive: boolean) => {
    suspendMutation.mutate({ userId, action: isActive ? "deactivate" : "reactivate" });
  };

  const handleRoleToggle = (userId: string, role: string, currentValue: boolean) => {
    roleToggleMutation.mutate({ userId, role, value: !currentValue });
  };

  const handleDeleteClick = (user: UserWithStats) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedUser) {
      deleteMutation.mutate(selectedUser.id);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/admin")}
            data-testid="button-back-to-admin"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Admin
          </Button>
          <h1 className="text-3xl font-bold">User Management</h1>
        </div>
      </div>

      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-users"
                />
              </div>
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-role-filter">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
                <SelectItem value="business">Business</SelectItem>
                <SelectItem value="regular">Regular Users</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="deactivated">Deactivated</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Activity</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No users found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers?.map((u) => (
                      <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <div className="font-medium" data-testid={`text-user-name-${u.id}`}>
                                {u.firstName && u.lastName ? `${u.firstName} ${u.lastName}` : "No name"}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell data-testid={`text-user-email-${u.id}`}>{u.email || "No email"}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {u.isAdmin && (
                              <Badge variant="default" data-testid={`badge-admin-${u.id}`}>
                                <Shield className="w-3 h-3 mr-1" />
                                Admin
                              </Badge>
                            )}
                            {u.isBusiness && (
                              <Badge variant="secondary" data-testid={`badge-business-${u.id}`}>
                                <Building2 className="w-3 h-3 mr-1" />
                                Business
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {!u.isActive ? (
                            <Badge variant="destructive" data-testid={`badge-deactivated-${u.id}`}>Deactivated</Badge>
                          ) : u.suspendedAt ? (
                            <Badge variant="destructive" data-testid={`badge-suspended-${u.id}`}>Suspended</Badge>
                          ) : (
                            <Badge variant="default" className="bg-green-500 hover:bg-green-600" data-testid={`badge-active-${u.id}`}>Active</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-muted-foreground">
                            {u.favoritesCount} favorites, {u.reviewsCount} reviews
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {u.createdAt ? formatDistanceToNow(new Date(u.createdAt), { addSuffix: true }) : "Unknown"}
                        </TableCell>
                        <TableCell className="text-right">
                          {u.id !== user.id && (
                            <div className="flex gap-1 justify-end">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleSuspendToggle(u.id, !!u.suspendedAt)}
                                disabled={suspendMutation.isPending || !u.isActive}
                                data-testid={`button-suspend-${u.id}`}
                              >
                                {u.suspendedAt ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRoleToggle(u.id, "isAdmin", u.isAdmin)}
                                disabled={roleToggleMutation.isPending}
                                data-testid={`button-toggle-admin-${u.id}`}
                              >
                                {u.isAdmin ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRoleToggle(u.id, "isBusiness", u.isBusiness)}
                                disabled={roleToggleMutation.isPending}
                                data-testid={`button-toggle-business-${u.id}`}
                              >
                                {u.isBusiness ? <Building2 className="w-4 h-4 text-destructive" /> : <Building2 className="w-4 h-4" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeactivateToggle(u.id, u.isActive)}
                                disabled={suspendMutation.isPending}
                                data-testid={`button-deactivate-${u.id}`}
                              >
                                {u.isActive ? "Deactivate" : "Reactivate"}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteClick(u)}
                                disabled={deleteMutation.isPending}
                                data-testid={`button-delete-${u.id}`}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent data-testid="dialog-delete-user-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete{" "}
              <strong>
                {selectedUser?.firstName} {selectedUser?.lastName} ({selectedUser?.email})
              </strong>
              ? This will also delete:
              <ul className="list-disc list-inside mt-2">
                <li>{selectedUser?.favoritesCount || 0} favorites</li>
                <li>{selectedUser?.reviewsCount || 0} reviews</li>
                <li>{selectedUser?.suggestionsCount || 0} suggestions</li>
                <li>All related purchases and data</li>
              </ul>
              <p className="mt-2 font-semibold text-destructive">This action cannot be undone.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
