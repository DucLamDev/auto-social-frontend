export type UserRole = "ADMIN" | "EDITOR" | "VIEWER";
export type Status = "DRAFT" | "FETCHED" | "AI_GENERATING" | "GENERATED" | "WAITING_REVIEW" | "APPROVED" | "SCHEDULED" | "QUEUED" | "PUBLISHING" | "PROCESSING" | "PUBLISHED" | "RETRY" | "FAILED" | "NEEDS_ACTION" | "POSSIBLE_DUPLICATE" | "ACTIVE" | "INACTIVE" | "CONNECTED" | "EXPIRED" | "RECONNECT_REQUIRED" | "RUNNING" | "COMPLETED" | "PARTIAL" | "CANCELLED" | "ARCHIVED" | "REJECTED";
export type ConnectorMode = "OFFICIAL_API" | "COMPATIBLE_API" | "BROWSER_ASSISTED" | "MANUAL";
export type PlatformGroup = "SOCIAL" | "BLOGGING" | "COMMUNITY" | "FORUM" | "DEVELOPER" | "MEDIA" | "COMMERCE" | "EVENT";
export type PlatformAvailability = "READY" | "API_REVIEW_REQUIRED" | "CREDENTIAL_REQUIRED" | "API_RESEARCH_REQUIRED" | "MANUAL_ONLY";
export type SourceType = "MANUAL" | "URL" | "RSS" | "SITEMAP" | "WORDPRESS";
export type AiProviderId = "openai" | "deepseek" | "gemini" | "vpsttt";
export interface AiProviderOption { id: AiProviderId; label: string; model: string; configured: boolean; isDefault: boolean; }
/** Whether the backend can create images with VPSTTT AI. */
export interface AiImageStatus { configured: boolean; model: string; provider?: "vpsttt" | "openai"; }
/** Name of the service that draws AI images, as shown to the user. */
export const aiImageProviderLabel = (status?: Pick<AiImageStatus, "provider"> | null) => status?.provider === "openai" ? "GPT Image (OpenAI)" : "VPSTTT AI";
export interface User { id: string; email: string; name: string; role: UserRole; avatarUrl?: string | null; }
export type PlatformAutomationStatus = "READY_AFTER_CREDENTIALS" | "READY_AFTER_LOGIN" | "API_CONNECTOR_REQUIRED" | "BROWSER_RECIPE_REVIEW_REQUIRED" | "POLICY_BLOCKED" | "PLATFORM_RESEARCH_REQUIRED";
export interface PlatformAutomationMetadata { status: PlatformAutomationStatus; route: "API" | "PLAYWRIGHT" | "NONE"; automaticPublishing: boolean; connectorKey?: string; browserRecipe?: string; browserRecipeRevision?: number; loginCaptureRequired?: boolean; permissionAttestationRequired?: boolean; autoSubmitDefault?: boolean; mediaUploadSupported?: boolean; requiredAccountSettings?: string[]; reasonCode?: string; }
export interface Capability { text: boolean; image: boolean; video: boolean; article: boolean; delete: boolean; schedule: boolean; analytics: boolean; metadata?: { automation?: PlatformAutomationMetadata }; }
export interface Platform { id: string; name: string; slug: string; mode: ConnectorMode; groupKey?: PlatformGroup; connectorKey?: string; enabled: boolean; connectorStatus?: PlatformAvailability; docsUrl?: string | null; defaultSettings?: Record<string, unknown>; capabilities: Capability; accountCount?: number; }
export interface PlatformAccount { id: string; platformId: string; platform?: Pick<Platform, "id" | "name" | "slug"> & Partial<Pick<Platform, "mode" | "connectorStatus" | "connectorKey" | "defaultSettings">>; name: string; username?: string | null; externalId?: string | null; settings?: Record<string, unknown>; enabled: boolean; status: "CONNECTED" | "EXPIRED" | "RECONNECT_REQUIRED" | "DISCONNECTED" | "DISABLED" | "ERROR"; lastCheckedAt?: string | null; browserSessionConfigured?: boolean; credential?: { status?: string; expiresAt?: string | null; updatedAt?: string | null } | null; oauthConfigured?: boolean; oauthToken?: { expiresAt?: string | null; updatedAt?: string | null } | null; /** Posts this account published that are still live (account list, backend 1.21.0+). */ publishedCount?: number; }
export interface ContentSource { id: string; name: string; type: SourceType; url?: string | null; enabled: boolean; status: "ACTIVE" | "PAUSED" | "ERROR"; articleCount?: number; lastFetchedAt?: string | null; }
export interface SourceArticle { id: string; sourceId: string; title: string; description?: string | null; canonicalUrl?: string | null; author?: string | null; publishedAt?: string | null; tags: string[]; status: "DISCOVERED" | "FETCHED" | "DUPLICATE" | "FAILED"; errorMessage?: string | null; createdAt: string; source: { id: string; name: string; type: SourceType }; content?: { id: string; status: Status } | null; }
export interface Content { id: string; title: string; description?: string | null; body?: string; canonicalUrl?: string | null; status: Status; source?: { id: string; name: string; type?: SourceType } | null; tags?: string[]; imageUrl?: string | null; variantsCount?: number; createdAt: string; updatedAt?: string; }
/** AI image plan of one variant: what to draw and how far the generation got. */
export interface VariantImagePlan { type: "none" | "image" | "video" | "document"; prompt?: string | null; altText?: string; size?: string; status?: "pending" | "generating" | "generated" | "failed" | "removed"; error?: string | null; }
/** The last "Viết lại bằng AI" request on a draft (runs in the background on the server). */
export interface VariantAiRevision { status: "generating" | "done" | "failed"; instruction?: string; /** Review points chosen with "Sửa theo khuyến nghị". */ notes?: string[];
  /** The AI that edits ("Claude Opus"); absent on older backends. */ writerLabel?: string; startedAt?: string; finishedAt?: string | null; error?: string | null; }
export type AiApprovalStatus = "running" | "approved" | "rejected" | "failed";
export type AiBrandRisk = "none" | "low" | "medium" | "high";
/** The final AI approver's verdict on one draft; a post needs "approved" (for its current text) before anyone can approve it. */
export interface AiApproval {
  status: AiApprovalStatus;
  /** `provider:model` of the approver, e.g. `vpsttt:claude:opus`. */
  approver: string;
  /** Human label of the approver, e.g. "Claude Opus". */
  approverLabel: string;
  score?: number;
  risk?: AiBrandRisk;
  /** True when the approver found clumsy seeding (an ad dressed up as a user's opinion). */
  seeding?: boolean;
  reasons?: string[];
  startedAt: string;
  finishedAt?: string | null;
  error?: string | null;
}
/** A "running" final approval started longer ago than this was lost (server restart) and may be started again, as on the server. */
export const AI_APPROVAL_LOST_AFTER_MS = 10 * 60 * 1000;
/** True while the final approver is really reading the post (not a run lost to a restart). */
export function aiApprovalRunning(approval?: Pick<AiApproval, "status" | "startedAt"> | null, now = Date.now()): boolean {
  if (approval?.status !== "running") return false;
  const startedAt = Date.parse(approval.startedAt);
  return Number.isFinite(startedAt) && now - startedAt < AI_APPROVAL_LOST_AFTER_MS;
}
/** One AI role configured on the server (reviewer or final approver). */
export interface AiRole { provider: AiProviderId; model: string; label: string; configured: boolean; }
/**
 * Who scores and who gives the final yes; `approvalEnabled` false (or older backends) means no final approval gate.
 * `reviser` (backend 1.28.0) edits drafts for "Viết lại bằng AI" / "Sửa theo khuyến nghị".
 */
export interface AiRoles { reviewer: AiRole; approver: AiRole; reviser?: AiRole; approvalEnabled: boolean; }
export interface ContentVariant { id: string; contentId: string; platform: string; platformSlug: string; title?: string | null; body: string; summary?: string | null; hashtags?: string[]; cta?: string | null; status: Status; recommended?: boolean; reason?: string | null; updatedAt?: string; image?: VariantImagePlan | null; aiRevision?: VariantAiRevision | null;
  aiApproval?: AiApproval | null;
  /** True when `aiApproval` was given for the current text; false once the post changed after it. */
  aiApprovalCurrent?: boolean;
  /** Company footer the system prints last when the post is published (backend 1.38.0+); null or absent when it gets none. */
  footer?: string | null;
  /** Admin review notes under the post, oldest first (backend 1.39.0+); absent on older backends. */
  comments?: VariantComment[]; }
/** One admin note under a post in "Content đợi duyệt"; `author` is null once that account was deleted. */
export interface VariantComment { id: string; body: string; createdAt: string; author: { id: string; displayName: string } | null }
export interface MediaAsset { id: string; contentId?: string | null; variantId?: string | null; type: "IMAGE" | "VIDEO" | "DOCUMENT"; storageKey: string; publicUrl?: string | null; mimeType: string; sizeBytes: number; altText?: string | null; generated?: boolean; createdAt: string; }
/** Why the last AI run failed (backend 1.23.2): cause, the platform being written, the AI provider. */
export interface AutomationErrorDetail { code: string; message: string; platform?: string; platformName?: string; provider?: string; at?: string }
export interface Campaign { id: string; name: string; content?: Pick<Content, "id" | "title">; status: Status; reviewMode?: "AUTOMATION" | "EXISTING_CAMPAIGN" | "CONTENT"; automationState?: Status | null; automationErrorCode?: string | null; automationErrorDetail?: AutomationErrorDetail | null; automationVariantIds?: string[]; automationAccountIds?: string[]; targetsCount?: number; publishedCount?: number; failedCount?: number; needsActionCount?: number; activeCount?: number; scheduledCount?: number; scheduledAt?: string | null; createdAt: string; }
export interface PublishedPost {
  id: string;
  publishJobId: string;
  title: string;
  url: string | null;
  publishedAt: string;
  campaign: { id: string; name: string };
  account: { id: string; name: string };
  platform: { id: string; slug: string; name: string };
}
export type PublishNeedsAction = {
  kind: "MODERATION" | "RECONCILIATION" | "BROWSER_LOGIN" | "BROWSER_REVIEW" | "POLICY_BLOCKED" | "EXTENSION_PENDING" | "EXTENSION_ACTION";
  /** EXTENSION_PENDING: when a Chrome extension picked the job up (it is being posted); absent while still waiting. */
  claimedAt?: string;
  /** EXTENSION_PENDING, still waiting: the polling Chrome's extension is too old for this destination (backend 1.28.2). */
  outdatedExtension?: { deviceName: string; engine: string };
  /**
   * EXTENSION_PENDING, still waiting: the account has to sign in again first, so Chrome is not given the post; it goes
   * out by itself once a check signs in (session keep-alive, backend 1.41.0). `message`: the last sign-in check's result.
   */
  sessionHold?: { message?: string; checkedAt?: string };
  externalPostId?: string;
  url?: string;
  /** MODERATION: the extension sent the post but could not confirm it (not a moderator queue). */
  unconfirmed?: boolean;
  /** MODERATION: the server's last automatic look for the approved post (backend 1.32.0, every 10 minutes). */
  lastCheck?: { at: string; outcome: string };
  canRetryAfterNotFound?: boolean;
  canResumeBrowser?: boolean;
  accountId?: string;
  reason?: string;
  message?: string;
  challengeKind?: string;
};
export interface PublishJob { reviewUrl?: string; reviewUrlKind?: "pending_queue" | "platform"; id: string; campaignId?: string; platform: string; account: string; accountStatus?: PlatformAccount["status"]; accountEnabled?: boolean; contentTitle: string; status: Status; attempt: number; maxAttempts?: number; scheduledAt?: string | null; startedAt?: string | null; finishedAt?: string | null; publishedUrl?: string | null; error?: { code: string; message: string } | null; needsAction?: PublishNeedsAction; }
export interface PromptTemplate { id: string; platform: string; platformSlug: string; name: string; systemPrompt: string; userPrompt?: string; version: number; active: boolean; updatedAt: string; }
export interface AuditLog { id: string; action: string; resource: string; resourceId?: string | null; actor?: { name: string; email?: string } | null; status?: "SUCCESS" | "FAILED"; requestId?: string; metadata?: Record<string, unknown>; createdAt: string; }
export interface DashboardMetrics { publishedToday: number; scheduled: number; failed: number; processing: number; connectedAccounts: number; enabledPlatforms: number; trend?: Array<{ date: string; published: number; failed: number }>; recentJobs?: PublishJob[]; }
export interface SystemSettings { ai: { model?: string; temperature?: number; configured?: boolean }; storage: { provider?: string; bucket?: string; configured?: boolean }; system: { timezone?: string; defaultLocale?: string; pollingInterval?: number }; }
