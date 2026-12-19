"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resourcesService, type ListParams } from "@/services/resources.service";
import { env } from "@/config/env";
import { aiApprovalRunning, type ContentVariant } from "@/types/domain";

export const resourceKeys = {
  aiProviders: ["ai-providers"] as const,
  aiImageStatus: ["ai-image-status"] as const,
  aiRoles: ["ai-roles"] as const,
  platforms: (params?: ListParams) => ["platforms", params ?? {}] as const,
  accounts: (params?: ListParams) => ["accounts", params ?? {}] as const,
  sources: (params?: ListParams) => ["sources", params ?? {}] as const,
  sourceArticles: (params?: ListParams) => ["source-articles", params ?? {}] as const,
  contents: (params?: ListParams) => ["contents", params ?? {}] as const,
  content: (id: string) => ["content", id] as const,
  variants: (id: string) => ["variants", id] as const,
  campaigns: (params?: ListParams) => ["campaigns", params ?? {}] as const,
  jobs: (params?: ListParams) => ["publish-jobs", params ?? {}] as const,
  publishedPosts: (params?: ListParams) => ["published-posts", params ?? {}] as const,
  jobMetrics: (todayFrom: string, todayTo: string) => ["publish-job-metrics", todayFrom, todayTo] as const,
  prompts: ["prompts"] as const, logs: (params?: ListParams) => ["logs", params ?? {}] as const, settings: ["settings"] as const,
  publishLogs: (params?: ListParams) => ["publish-logs", params ?? {}] as const,
  oauthProviders: ["oauth-providers"] as const,
  accountHealth: ["account-health"] as const,
  extensionDevices: ["extension-devices"] as const,
  media: (params?: ListParams) => ["media", params ?? {}] as const,
};
export function useAiImageStatus() { return useQuery({ queryKey: resourceKeys.aiImageStatus, queryFn: resourcesService.aiImageStatus, staleTime: 300_000 }); }
export function useAiProviders() { return useQuery({ queryKey: resourceKeys.aiProviders, queryFn: resourcesService.aiProviders, staleTime: 300_000 }); }
/** Reviewer and final approver; `data` is null on backends without AI roles (then nothing waits for an AI approval). */
export function useAiRoles() { return useQuery({ queryKey: resourceKeys.aiRoles, queryFn: resourcesService.aiRoles, staleTime: 300_000 }); }
export function usePlatforms(params?: ListParams) { return useQuery({ queryKey: resourceKeys.platforms(params), queryFn: () => resourcesService.platforms(params) }); }
export function useAccounts(params?: ListParams) { return useQuery({ queryKey: resourceKeys.accounts(params), queryFn: () => resourcesService.accounts(params) }); }
export function useOAuthProviders() { return useQuery({ queryKey: resourceKeys.oauthProviders, queryFn: resourcesService.oauthProviders, staleTime: 300_000 }); }
/** Polled app-wide (top bar badge), so it refreshes less often than the job list. */
export function useAccountHealth() { return useQuery({ queryKey: resourceKeys.accountHealth, queryFn: resourcesService.accountHealth, refetchInterval: Math.max(env.pollIntervalMs * 3, 30_000) }); }
export function useExtensionDevices() { return useQuery({ queryKey: resourceKeys.extensionDevices, queryFn: resourcesService.extensionDevices, refetchInterval: 30_000 }); }
export function useExtensionLoginChecks() { return useQuery({ queryKey: ["extension-login-checks"], queryFn: resourcesService.extensionLoginChecks, refetchInterval: 5_000 }); }
export function useSessionKeepAlive() { return useQuery({ queryKey: ["session-keepalive"], queryFn: resourcesService.sessionKeepAlive, staleTime: 60_000 }); }
export function useSources(params?: ListParams) { return useQuery({ queryKey: resourceKeys.sources(params), queryFn: () => resourcesService.sources(params) }); }
export function useSourceArticles(params?: ListParams) { return useQuery({ queryKey: resourceKeys.sourceArticles(params), queryFn: () => resourcesService.sourceArticles(params) }); }
export function useContents(params?: ListParams) { return useQuery({ queryKey: resourceKeys.contents(params), queryFn: () => resourcesService.contents(params) }); }
export function useContent(id: string) { return useQuery({ queryKey: resourceKeys.content(id), queryFn: () => resourcesService.content(id), enabled: Boolean(id) }); }
/** How often the variant list refreshes: always on a live review, otherwise while the server still works on a variant (AI text, rewrite, image, final approval). */
export function variantsPollInterval(items: ContentVariant[] | undefined, live: boolean): number | false {
  if (live) return 2_000;
  return items?.some((v) => v.status === "AI_GENERATING" || v.aiRevision?.status === "generating" || v.image?.status === "generating" || aiApprovalRunning(v.aiApproval)) ? 3_000 : false;
}
export function useVariants(id: string, live = false) { return useQuery({ queryKey: resourceKeys.variants(id), queryFn: () => resourcesService.variants(id), enabled: Boolean(id), refetchInterval: (query) => variantsPollInterval(query.state.data?.items, live) }); }
export function useCampaigns(params?: ListParams) { return useQuery({ queryKey: resourceKeys.campaigns(params), queryFn: () => resourcesService.campaigns(params) }); }
export function useAiCampaigns() { return useQuery({ queryKey: ["campaigns", "ai-review"], queryFn: resourcesService.aiReviewContents, refetchInterval: 2_000, staleTime: 0 }); }
export function usePublishJobs(params?: ListParams, polling = true) { return useQuery({ queryKey: resourceKeys.jobs(params), queryFn: () => resourcesService.publishJobs(params), refetchInterval: polling ? env.pollIntervalMs : false }); }
export function usePublishedPosts(params?: ListParams) { return useQuery({ queryKey: resourceKeys.publishedPosts(params), queryFn: () => resourcesService.publishedPosts(params), refetchInterval: env.pollIntervalMs }); }
export function usePublishJobContent(id: string) { return useQuery({ queryKey: ["publish-jobs", "content", id], queryFn: () => resourcesService.publishJobContent(id), enabled: Boolean(id) }); }
export function usePublishJobMetrics(todayFrom: string, todayTo: string) { return useQuery({ queryKey: resourceKeys.jobMetrics(todayFrom, todayTo), queryFn: () => resourcesService.publishJobMetrics(todayFrom, todayTo), refetchInterval: env.pollIntervalMs }); }
export function usePrompts() { return useQuery({ queryKey: resourceKeys.prompts, queryFn: () => resourcesService.prompts() }); }
export function useLogs(params?: ListParams, enabled = true) { return useQuery({ queryKey: resourceKeys.publishLogs(params), queryFn: () => resourcesService.publishLogs(params), enabled }); }
export function useAudit(params?: ListParams, enabled = true) { return useQuery({ queryKey: resourceKeys.logs(params), queryFn: () => resourcesService.logs(params), enabled }); }
export const usePublishLogs = useLogs;
export function useMedia(params?: ListParams, refetchInterval?: number | false) { return useQuery({ queryKey: resourceKeys.media(params), queryFn: () => resourcesService.media(params), refetchInterval: refetchInterval ?? false }); }
export function useSettings() { return useQuery({ queryKey: resourceKeys.settings, queryFn: resourcesService.settings }); }
export function useGeminiKeys() { return useQuery({ queryKey: ["gemini-keys"], queryFn: resourcesService.geminiKeys, refetchInterval: 30_000 }); }
export function useChatIntegration() { return useQuery({ queryKey: ["chat-integration"], queryFn: resourcesService.chatIntegration, refetchInterval: 30_000 }); }
export function useBrandProfile() { return useQuery({ queryKey: ["brand-profile"], queryFn: resourcesService.brandProfile }); }
export function useInvalidate() { const client = useQueryClient(); return (...keys: string[]) => Promise.all(keys.map((key) => client.invalidateQueries({ queryKey: [key] }))); }
export function useResourceMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>, invalidate: string[]) { const client = useQueryClient(); return useMutation({ mutationFn, onSuccess: async () => { await Promise.all(invalidate.map((key) => client.invalidateQueries({ queryKey: [key] }))); } }); }
