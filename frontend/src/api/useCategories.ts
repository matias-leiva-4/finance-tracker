import { useQuery } from "@tanstack/react-query";
import { apiClient } from "./client";
import { load } from "./load";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: (context) =>
      load(context, (signal) => apiClient.GET("/api/categories/", { signal })),
  });
}
