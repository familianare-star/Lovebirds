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

export function useGooglePlacesPhoto() {
  const mutation = useMutation({
    mutationFn: async ({ businessName, address }: FetchPhotoParams): Promise<FetchPhotoResponse> => {
      // apiRequest returns a Response object that needs to be parsed
      const response = await apiRequest("POST", "/api/admin/fetch-business-photo", {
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
