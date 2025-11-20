import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface FetchPhotoParams {
  businessName: string;
  address: string;
}

interface FetchPhotoResponse {
  success: boolean;
  photoUrls: string[];
}

interface UseGooglePlacesPhotoOptions {
  usePublicEndpoint?: boolean;
}

export function useGooglePlacesPhoto(options: UseGooglePlacesPhotoOptions = {}) {
  const { usePublicEndpoint = false } = options;
  
  const endpoint = usePublicEndpoint 
    ? "/api/fetch-business-photo"  // Public endpoint for unauthenticated users
    : "/api/admin/fetch-business-photo";  // Admin endpoint for authenticated admins

  const mutation = useMutation({
    mutationFn: async ({ businessName, address }: FetchPhotoParams): Promise<FetchPhotoResponse> => {
      // apiRequest returns a Response object that needs to be parsed
      const response = await apiRequest("POST", endpoint, {
        businessName,
        address,
      });
      
      const data = await response.json() as FetchPhotoResponse;
      return data;
    },
  });

  return {
    fetchPhoto: mutation.mutate,
    fetchPhotoAsync: mutation.mutateAsync,
    isLoading: mutation.isPending,
    error: mutation.error,
    data: mutation.data,
    reset: mutation.reset,
  };
}
