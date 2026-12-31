import { apiList, apiRequest } from "@/services/api/client";
import type { ListResult } from "@/services/api/types";
import { ApiError } from "@/services/api/errors";
import type { AiApproval, AiImageStatus, AiProviderId, AutomationErrorDetail, AiProviderOption, AiRole, AiRoles, AuditLog, Campaign, Capability, ConnectorMode, Content, ContentSource, ContentVariant, MediaAsset, Platform, PlatformAccount, PlatformAvailability, PlatformGroup, PromptTemplate, PublishJob, SourceArticle, Status, SystemSettings, VariantAiRevision, VariantComment, VariantImagePlan } from "@/types/domain";
import type { components } from "@/generated/api/schema";
import type { PublishedPost } from "@/types/domain";

export type AccountConnectionTestResult = components["schemas"]["ConnectionTestContractDto"];
export type PublishJobContent = {
  jobId: string; status: Status; platform: string; platformName?: string; accountName: string;
  moderationPending: boolean; contentUpdatedAt?: string;
  reviewUrl?: string; reviewUrlKind?: PublishJob["reviewUrlKind"];
  title?: string | null; body: string; hashtags: string[]; canonicalUrl?: string | null;
  /** How the destination shows the body (backend 1.36.0+); older backends leave it out and the text shows as typed. */
  format?: "markdown" | "plain" | "html";
  media: Array<{ type: string; url: string; altText?: string; mimeType?: string }>;
};
export type AccountHealth = components["schemas"]["AccountHealthContractDto"];
export type AttentionAccount = components["schemas"]["AttentionAccountContractDto"];
export type MaintenanceRun = components["schemas"]["MaintenanceRunContractDto"];
export type ExtensionDevice = { id: string; name: string; lastSeenAt?: string | null; createdAt: string };
export type GeminiKeysSettings = { revision: string; source: "environment" | "saved"; maxKeys: number; slots: Array<{ slot: number; configured: boolean; active: boolean; retryAt: string | null }> };
export type ChatIntegrationSettings = components["schemas"]["ChatIntegrationContractDto"];
export type ChatIntegrationUpdate = components["schemas"]["UpdateChatIntegrationDto"];
export type ChatTestResult = components["schemas"]["ChatTestResultContractDto"];
export type GeminiKeysUpdate = { revision: string; changes: Array<{ slot: number; apiKey?: string; clear?: boolean }> };
export type BrandProfileView = components["schemas"]["BrandProfileViewDto"];
export type BrandProfileContent = components["schemas"]["BrandProfileContentDto"];
export type AccountDeleteResult = { deleted: string[]; blocked: Array<{ id: string; name: string; reason: string }>; notFound: string[] };
export type AccountImportResult ={ imported: number; skipped?: number; queued: number; batchId: string | null; rows: Array<{ id?: string; row: string; name: string; setup?: string; issue?: string }> };
/** One social added by hand to the extension flow: the same fields as one row of the accounts file. */
export type ImportOneAccountInput = {
  deviceId: string; platform: string; provider: "password" | "google"; loginUsername: string;
  password?: string; totpSecret?: string; expectedUsername?: string; profileUrl?: string; targetUrl?: string; category?: string; tags?: string;
};
export type ApiAccountImportStatus = "CONNECTED" | "CHECK_FAILED" | "OAUTH_REQUIRED" | "INVALID_ROW" | "NOT_SUPPORTED" | "ACCOUNT_BUSY" | "DUPLICATE_ROW";
export type ApiAccountImportResult = { total: number; connected: number; needsAttention: number; rows: Array<{ row: number; platform: string; slug?: string; name: string; status: ApiAccountImportStatus; message: string; accountId?: string }> };
/** One AI campaign idea for all chosen platforms: name and brief fill the campaign form; angle, whyEffective and platformFit explain it. */
/** The reviewer's 1-10 scores of one idea (backend 1.25.0); absent when scoring was unavailable. */
export type CampaignSuggestionReview = { score: number; platformFit: number; readerValue: number; brandFit: number; engagement: number; weakness: string };
export type CampaignSuggestion = { name: string; brief: string; angle: string; whyEffective: string; platformFit: string; review?: CampaignSuggestionReview; recommended?: boolean };
/**
 * The session keep-alive's view of one Chrome account (backend 1.41.0). `nextAt`: when Chrome next visits it (null while a
 * check is queued or running, or with the keep-alive off). `failing`: its last sign-in check failed. `verifyOnly`: after 3
 * failed sign-ins the visits only look for a session restored by hand. `heldPosts`: its posts waiting for that sign-in.
 */
export type SessionKeepAliveInfo = { nextAt: string | null; verifyOnly: boolean; failing: boolean; heldPosts: number };
/** How often Chrome visits each account to keep it signed in; 0 turns it off (backend 1.41.0). */
export type SessionKeepAliveSettings = { intervalHours: number; options: number[]; updatedAt: string | null };
export type ExtensionLoginCheckRow = { id: string; name: string; platform: string; configured: boolean; autoLogin?: boolean; issues: string[]; deviceId?: string;
  posting?: { status: string; implemented: boolean; engine?: string; message: string; url?: string };
  attempts?: Array<{ method: string; available: boolean; check: { status: string; message?: string | null; finishedAt?: string | null } | null }>;
  /** Null for accounts the keep-alive does not look after; absent on older backends. */
  keepAlive?: SessionKeepAliveInfo | null;
  /** `source` "keepalive": the automatic run of the session keep-alive; "manual": a Test from the web. */
  check: { id: string; status: string; message?: string | null; detectedUsername?: string | null; finishedAt?: string | null; source?: string } | null };
/**
 * How a destination shows the post: `markdown` renders Markdown, `plain` shows the text as typed, `rich` is a
 * formatting editor that receives the post already formatted. Older backends omit it (then `format` decides).
 */
export type PreviewAppearance = "markdown" | "plain" | "rich";
export type VariantPreview = {
  title: string; body: string; format: "plain" | "markdown" | "html";
  /** Tags really sent in the destination's tag field. */
  tags: string[];
  group: string; engine: string | null; maxChars: number | null; length: number; overLimit: boolean;
  appearance?: PreviewAppearance;
  /** Where on the site the post goes, from the account's settings. */
  destination?: { community?: string; category?: string; flair?: string; language?: "vi" | "en" };
};
export type ExtensionEngine = "xenforo" | "discourse" | "phpbb" | "medium" | "substack" | "quora" | "reddit" | "slideshare" | "aws-builder" | "tinhte" | "pixelfed" | "mastodon" | "bluesky" | "tumblr" | "devto" | "minds" | "stackexchange" | "lemmy" | "discuit" | "linkedin" | "differ" | "dzone" | "dailydev" | "producthunt" | "disqus" | "mewe" | "vanilla" | "ubiquiti" | "huggingface" | "blogger" | "invision" | "flarum" | "zendesk" | "wordpress";
export type ExtensionDeliveryInput = { enabled: boolean; engine?: ExtensionEngine; targetUrl?: string; autoSubmit?: boolean; tags?: string[]; category?: string; flair?: string };
export type ExtensionSessionInput = { deviceId: string; expectedUsername: string; profileUrl?: string; identitySelector?: string; provider: "password" | "google"; autoLogin: boolean; autoTotp: boolean; loginUrl?: string; loginUsername?: string; password?: string; totpSecret?: string };

type QueryValue = string | number | boolean | null | undefined;
export type ListParams = { [key: string]: QueryValue; page?: number; limit?: number; search?: string; status?: string; sourceId?: string; platformId?: string; contentId?: string; variantId?: string; from?: string; to?: string; group?: PlatformGroup; mode?: ConnectorMode; availability?: PlatformAvailability; enabled?: boolean };
type Contract = components["schemas"];
type RawPlatform = Contract["PlatformContractDto"] & { connectorKey?: string; groupKey?: PlatformGroup; defaultSettings?: Record<string, unknown> };
type RawAccount = Omit<Contract["PlatformAccountContractDto"], "platform"> & {
  browserSessionConfigured?: boolean;
  platform?: NonNullable<Contract["PlatformAccountContractDto"]["platform"]> & {
    connectorKey?: string;
    defaultSettings?: Record<string, unknown>;
  };
};
type RawSource = Contract["ContentSourceContractDto"];
type RawSourceArticle = Omit<Contract["SourceArticleContractDto"], "content"> & { content?: SourceArticle["content"] };
/** `aiApproval` / `aiApprovalCurrent`: the final AI approval (backend with three AI roles; not in the generated schema yet). */
type RawVariant = Contract["ContentVariantContractDto"] & { aiApproval?: unknown; aiApprovalCurrent?: unknown };
type RawComment = Contract["VariantCommentContractDto"];
type RawContent = Contract["ContentContractDto"] & { variants?: RawVariant[] };
type RawCampaign = { id: string; name: string; status: Status; reviewMode?: "AUTOMATION" | "EXISTING_CAMPAIGN" | "CONTENT"; automationState?: Status | null; automationErrorCode?: string | null; automationErrorDetail?: AutomationErrorDetail | null; automationVariantIds?: string[]; automationAccountIds?: string[]; scheduledAt?: string | null; createdAt: string; content?: { id: string; title: string }; _count?: { targets?: number }; targets?: Array<{ publishJobs?: RawJob[] }>; progress?: { total?: number; published?: number; failed?: number; needsAction?: number; active?: number; scheduled?: number; cancelled?: number } };
type RawAttempt = Contract["PublishAttemptLogContractDto"] & { responseMetadata?: unknown };
type RawPublishedPost = {
  id: string; publishJobId: string; url: string | null; publishedAt: string;
  platformAccount: PublishedPost["account"] & { platform: PublishedPost["platform"] };
  job: { target: { campaign: PublishedPost["campaign"]; contentVariant: { title: string | null } } };
};
type RawJob = { reviewUrl?: string; reviewUrlKind?: PublishJob["reviewUrlKind"]; id: string; status: Status; scheduledAt?: string | null; lockedAt?: string | null; attemptCount: number; maxAttempts: number; lastErrorCode?: string | null; lastErrorMessage?: string | null; platformAccount?: { id?: string; name: string; enabled?: boolean; status?: PlatformAccount["status"]; platform?: { slug: string; name: string } }; target?: { campaign?: { id: string; name: string }; contentVariant?: { id?: string; title?: string | null } }; publishedPost?: { url?: string | null } | null; attempts?: RawAttempt[] };
type RawPrompt = Omit<Contract["PromptTemplateContractDto"], "platform"> & { platform?: { slug: string; name: string } | null };
type RawSetting = Contract["SystemSettingContractDto"];
type RawPublishLog = Omit<Contract["PublishAttemptLogContractDto"], "job"> & { job: RawJob };
type RawAuditLog = Omit<Contract["AuditLogContractDto"], "actor"> & { actor?: { displayName?: string; email?: string } | null };
type RawMedia = Contract["MediaAssetContractDto"] & { metadata?: unknown };

export type AutomateCampaignInput = {
  name: string;
  brief: string;
  platformAccountIds: string[];
  mediaAssetIds?: string[];
  /** Let VPSTTT AI create one image per destination that can attach it (default on). */
  generateImages?: boolean;
  /** Publish posts the AI quality check passed as soon as they are ready, without review. */
  autoPublish?: boolean;
  aiProvider: AiProviderId;
  scheduledAt?: string;
  timezone: string;
  publishImmediately: boolean;
};

type RawAutomateCampaignResult = {
  campaign: RawCampaign;
  content: RawContent;
  generatedVariants: number;
  jobsCreated: number;
  activated: boolean;
  /** Review decisions: accounts of an approved platform that got no post because they were not ready. */
  skippedAccounts?: { id: string; name: string; platform: string; reason: string; reasonLabel: string }[];
  /** Review decisions: drafts kept waiting because their platform had no ready account. */
  waitingVariantIds?: string[];
  /** Review decisions: drafts kept waiting because the final AI approver has not approved their current text. */
  unapprovedVariants?: { id: string; platform: string; message: string }[];
};

const defaultCapability: Capability = { text: false, image: false, video: false, article: false, delete: false, schedule: false, analytics: false };
const mapPlatform = (item: RawPlatform): Platform => ({ id: item.id, name: item.name, slug: item.slug, mode: item.mode, groupKey: item.groupKey, connectorKey: item.connectorKey, enabled: item.enabled, connectorStatus: item.availability as Platform["connectorStatus"], docsUrl: item.docsUrl, defaultSettings: item.defaultSettings, capabilities: { ...defaultCapability, ...item.capability }, accountCount: item._count?.accounts ?? 0 });
const mapAccount = (item: RawAccount): PlatformAccount => ({ id: item.id, platformId: item.platformId, platform: item.platform ? { id: item.platformId, name: item.platform.name, slug: item.platform.slug, mode: item.platform.mode, connectorStatus: item.platform.availability as Platform["connectorStatus"], connectorKey: item.platform.connectorKey, defaultSettings: item.platform.defaultSettings } : undefined, name: item.name, username: item.username, externalId: item.externalId, settings: item.settings ?? undefined, enabled: item.enabled, status: item.status, lastCheckedAt: item.lastTestedAt, browserSessionConfigured: item.browserSessionConfigured, credential: item.credential, oauthConfigured: Boolean(item.oauthToken), oauthToken: item.oauthToken, ...(typeof item.publishedCount === "number" ? { publishedCount: item.publishedCount } : {}) });
const mapSource = (item: RawSource): ContentSource => ({ id: item.id, name: item.name, type: item.type, url: item.url, enabled: item.enabled, status: item.enabled ? "ACTIVE" : "PAUSED", articleCount: item._count?.articles ?? 0, lastFetchedAt: item.lastFetchedAt });
const mapImagePlan = (value: unknown): VariantImagePlan | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const plan = value as Record<string, unknown>;
  const text = (key: string) => typeof plan[key] === "string" ? plan[key] as string : undefined;
  const type = text("type");
  const status = text("status");
  return {
    type: type === "image" || type === "video" || type === "document" ? type : "none",
    prompt: text("prompt") ?? null,
    altText: text("altText") ?? "",
    size: text("size"),
    status: status === "pending" || status === "generating" || status === "generated" || status === "failed" || status === "removed" ? status : undefined,
    error: text("error") ?? null,
  };
};
const mapAiRevision = (value: unknown): VariantAiRevision | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const revision = value as Record<string, unknown>;
  const text = (key: string) => typeof revision[key] === "string" ? revision[key] as string : undefined;
  const status = text("status");
  if (status !== "generating" && status !== "done" && status !== "failed") return null;
  const notes = Array.isArray(revision.notes) ? revision.notes.filter((note): note is string => typeof note === "string") : undefined;
  return { status, instruction: text("instruction") ?? "", ...(notes ? { notes } : {}), startedAt: text("startedAt"), finishedAt: text("finishedAt") ?? null, error: text("error") ?? null };
};
const AI_APPROVAL_STATUSES: readonly AiApproval["status"][] = ["running", "approved", "rejected", "failed"];
const AI_BRAND_RISKS: readonly NonNullable<AiApproval["risk"]>[] = ["none", "low", "medium", "high"];
const mapAiApproval = (value: unknown): AiApproval | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const approval = value as Record<string, unknown>;
  const text = (key: string) => typeof approval[key] === "string" ? approval[key] as string : undefined;
  const status = AI_APPROVAL_STATUSES.find((item) => item === approval.status);
  if (!status) return null;
  const risk = AI_BRAND_RISKS.find((item) => item === approval.risk);
  const reasons = Array.isArray(approval.reasons) ? approval.reasons.filter((reason): reason is string => typeof reason === "string" && reason.trim() !== "") : undefined;
  return {
    status, approver: text("approver") ?? "", approverLabel: text("approverLabel") ?? "",
    ...(typeof approval.score === "number" && Number.isFinite(approval.score) ? { score: approval.score } : {}),
    ...(risk ? { risk } : {}),
    ...(typeof approval.seeding === "boolean" ? { seeding: approval.seeding } : {}),
    ...(reasons ? { reasons } : {}),
    startedAt: text("startedAt") ?? "", finishedAt: text("finishedAt") ?? null, error: text("error") ?? null,
  };
};
const AI_PROVIDER_IDS: readonly AiProviderId[] = ["openai", "deepseek", "gemini", "vpsttt"];
const mapAiRole = (value: unknown): AiRole | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const role = value as Record<string, unknown>;
  const provider = AI_PROVIDER_IDS.find((item) => item === role.provider);
  if (!provider) return null;
  const model = typeof role.model === "string" ? role.model : "";
  return { provider, model, label: typeof role.label === "string" && role.label.trim() ? role.label : model ? `${provider} · ${model}` : provider, configured: role.configured === true };
};
const mapComment = (item: RawComment): VariantComment => ({ id: item.id, body: item.body, createdAt: item.createdAt, author: item.author ? { id: item.author.id, displayName: item.author.displayName } : null });
const mapVariant = (item: RawVariant): ContentVariant => ({ image: mapImagePlan(item.mediaRecommendation), aiRevision: mapAiRevision(item.aiRevision), aiApproval: mapAiApproval(item.aiApproval), ...(typeof item.aiApprovalCurrent === "boolean" ? { aiApprovalCurrent: item.aiApprovalCurrent } : {}), ...(typeof item.footer === "string" && item.footer.trim() ? { footer: item.footer } : {}), ...(Array.isArray(item.comments) ? { comments: item.comments.map(mapComment) } : {}), id: item.id, contentId: item.contentId, platform: item.platform?.name ?? item.platform?.slug ?? "Platform", platformSlug: item.platform?.slug ?? "unknown", title: item.title, body: item.body, summary: item.summary, hashtags: item.hashtags, cta: item.cta, status: item.status, recommended: item.recommended, reason: item.reason, updatedAt: item.updatedAt });
const mapContent = (item: RawContent): Content => ({ id: item.id, title: item.title, body: item.body, description: item.summary, canonicalUrl: item.canonicalUrl, status: item.status, source: item.sourceArticle?.source ?? null, variantsCount: item._count?.variants ?? item.variants?.length ?? 0, createdAt: item.createdAt, updatedAt: item.updatedAt });
const mapMedia = (item: RawMedia): MediaAsset => {
  const metadata = item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata)
    ? item.metadata as Record<string, unknown>
    : {};
  return {
    ...item,
    sizeBytes: Number(item.sizeBytes),
    ...(typeof metadata.altText === "string" ? { altText: metadata.altText } : {}),
    generated: metadata.generated === true,
  };
};
const mapCampaign = (item: RawCampaign): Campaign => { const jobs = item.targets?.flatMap((target) => target.publishJobs ?? []) ?? []; return { id: item.id, name: item.name, content: item.content, status: item.status, reviewMode: item.reviewMode, automationState: item.automationState, automationErrorCode: item.automationErrorCode, automationErrorDetail: item.automationErrorDetail ?? null, automationVariantIds: item.automationVariantIds, automationAccountIds: item.automationAccountIds, targetsCount: item.progress?.total ?? item._count?.targets ?? item.targets?.length ?? 0, publishedCount: item.progress?.published ?? jobs.filter((job) => job.status === "PUBLISHED").length, failedCount: item.progress?.failed ?? jobs.filter((job) => ["FAILED", "POSSIBLE_DUPLICATE"].includes(job.status)).length, needsActionCount: item.progress?.needsAction ?? jobs.filter((job) => job.status === "NEEDS_ACTION").length, activeCount: item.progress?.active ?? jobs.filter((job) => ["QUEUED", "PUBLISHING", "PROCESSING", "RETRY"].includes(job.status)).length, scheduledCount: item.progress?.scheduled ?? jobs.filter((job) => job.status === "SCHEDULED").length, scheduledAt: item.scheduledAt, createdAt: item.createdAt }; };
/** The server refreshes these notes every few minutes while that Chrome polls; an older one is stale. */
const EXTENSION_NOTE_MS = 15 * 60 * 1000;
/** "This Chrome's extension has no flow for this destination", while the note is recent. */
function outdatedExtension(note: unknown, now = Date.now()): { outdatedExtension?: { deviceName: string; engine: string } } {
  if (!note || typeof note !== "object" || Array.isArray(note)) return {};
  const { deviceName, engine, at } = note as Record<string, unknown>;
  const notedAt = typeof at === "string" ? Date.parse(at) : Number.NaN;
  if (typeof engine !== "string" || !(now - notedAt < EXTENSION_NOTE_MS)) return {};
  return { outdatedExtension: { deviceName: typeof deviceName === "string" && deviceName.trim() ? deviceName.trim() : "Chrome", engine } };
}
/**
 * "This post waits for its account to sign in again" (session keep-alive, backend 1.41.0), while the note is recent and
 * the account is still signed out: once it is connected again Chrome takes the post.
 */
function sessionHold(note: unknown, accountStatus: string | undefined, now = Date.now()): { sessionHold?: { message?: string; checkedAt?: string } } {
  if (!note || typeof note !== "object" || Array.isArray(note)) return {};
  if (accountStatus !== undefined && accountStatus !== "RECONNECT_REQUIRED") return {};
  const { at, message, checkedAt } = note as Record<string, unknown>;
  const notedAt = typeof at === "string" ? Date.parse(at) : Number.NaN;
  if (!(now - notedAt < EXTENSION_NOTE_MS)) return {};
  return { sessionHold: { ...(typeof message === "string" && message.trim() ? { message: message.trim() } : {}), ...(typeof checkedAt === "string" ? { checkedAt } : {}) } };
}
const mapJob = (item: RawJob): PublishJob => {
  const latest = item.attempts?.[0];
  const metadata = latest?.responseMetadata
    && typeof latest.responseMetadata === "object"
    && !Array.isArray(latest.responseMetadata)
    ? latest.responseMetadata as Record<string, unknown>
    : {};
  const commonProviderFields = {
    ...(typeof metadata.externalPostId === "string" ? { externalPostId: metadata.externalPostId } : {}),
    ...(typeof metadata.url === "string" ? { url: metadata.url } : {}),
  };
  const browserFields = {
    ...(item.platformAccount?.id ? { accountId: item.platformAccount.id } : {}),
    ...(typeof metadata.reason === "string" ? { reason: metadata.reason } : {}),
    ...(typeof metadata.message === "string" ? { message: metadata.message } : {}),
    ...(typeof metadata.challengeKind === "string" ? { challengeKind: metadata.challengeKind } : {}),
    ...(typeof metadata.actionUrl === "string" ? { url: metadata.actionUrl } : commonProviderFields),
  };
  const workerCrashUncertain = item.lastErrorCode === "WORKER_CRASH_UNCERTAIN_RESULT";
  const extensionCode = item.lastErrorCode?.startsWith("EXTENSION_") ? item.lastErrorCode.slice("EXTENSION_".length) : undefined;
  const check = metadata.moderationCheck && typeof metadata.moderationCheck === "object" && !Array.isArray(metadata.moderationCheck) ? metadata.moderationCheck as Record<string, unknown> : null;
  const lastCheck = check && typeof check.at === "string" && typeof check.outcome === "string" ? { lastCheck: { at: check.at, outcome: check.outcome } } : {};
  // Sent to the platform: held by its moderators, or sent without a confirmation. Both wait for the sync.
  const providerAction = extensionCode === "MODERATION_PENDING" || extensionCode === "SUBMIT_UNCONFIRMED" || metadata.moderationQueue === true
    ? { kind: "MODERATION" as const, ...commonProviderFields, ...lastCheck, ...(extensionCode === "SUBMIT_UNCONFIRMED" ? { unconfirmed: true } : {}), ...(item.lastErrorMessage ? { message: item.lastErrorMessage } : {}) }
    : metadata.extensionQueued === true && item.status === "NEEDS_ACTION"
    ? extensionCode
      ? { kind: "EXTENSION_ACTION" as const, reason: extensionCode, ...(item.lastErrorMessage ? { message: item.lastErrorMessage } : {}) }
      : { kind: "EXTENSION_PENDING" as const, ...(item.lockedAt ? { claimedAt: item.lockedAt } : { ...outdatedExtension(metadata.extensionUnsupported), ...sessionHold(metadata.extensionHeld, item.platformAccount?.status) }) }
    : metadata.reconciliationRequired === true || workerCrashUncertain
      ? {
          kind: "RECONCILIATION" as const,
          ...commonProviderFields,
          canRetryAfterNotFound: workerCrashUncertain
            || (metadata.submissionUncertain === true
              && metadata.providerAccepted !== true
              && metadata.persistenceRecoveryRequired !== true),
        }
      : metadata.policyBlocked === true
        ? { kind: "POLICY_BLOCKED" as const, ...browserFields }
        : metadata.browserAssisted === true && metadata.accountReconnectRequired === true
          ? { kind: "BROWSER_LOGIN" as const, ...browserFields, canResumeBrowser: true }
          : metadata.browserAssisted === true
            ? {
                kind: "BROWSER_REVIEW" as const,
                ...browserFields,
                canResumeBrowser: [
                  "AUTOMATION_BUSY",
                  "AUTOMATION_DISABLED",
                  "AUTOMATION_FAILED",
                  "EDITOR_NOT_FOUND",
                  "SUBMISSION_CONFIRMATION_REQUIRED",
                ].includes(String(metadata.reason ?? "")),
              }
      : undefined;
  return {
    id: item.id,
    campaignId: item.target?.campaign?.id,
    platform: item.platformAccount?.platform?.name ?? "Platform",
    account: item.platformAccount?.name ?? "—",
    accountStatus: item.platformAccount?.status,
    accountEnabled: item.platformAccount?.enabled,
    contentTitle: item.target?.contentVariant?.title || item.target?.campaign?.name || "Nội dung không có tiêu đề",
    status: item.status,
    attempt: item.attemptCount,
    maxAttempts: item.maxAttempts,
    scheduledAt: item.scheduledAt,
    startedAt: latest?.startedAt,
    finishedAt: latest?.finishedAt,
    publishedUrl: item.publishedPost?.url,
    reviewUrl: item.reviewUrl,
    reviewUrlKind: item.reviewUrlKind,
    // Extension states are explained by needsAction, not shown as a red error.
    error: (item.lastErrorCode || latest?.errorCode) && !(metadata.extensionQueued === true && item.status === "NEEDS_ACTION")
      ? {
          code: item.lastErrorCode || latest?.errorCode || "PUBLISH_ERROR",
          message: item.lastErrorMessage || latest?.errorMessage || "Xuất bản thất bại",
        }
      : null,
    needsAction: providerAction?.kind === "MODERATION" && item.status !== "NEEDS_ACTION" ? undefined : providerAction,
  };
};
const filterItems = <T>(items: T[], params: ListParams | undefined, text: (item: T) => string, status?: (item: T) => string) => items.filter((item) => (!params?.search || text(item).toLowerCase().includes(params.search.toLowerCase())) && (!params?.status || !status || status(item) === params.status));
const result = <T, U>(raw: ListResult<T>, items: U[]): ListResult<U> => ({ items, meta: raw.meta });

export const resourcesService = {
  extensionLoginChecks: () => apiRequest<ExtensionLoginCheckRow[]>("/extension/login-checks"),
  sessionKeepAlive: () => apiRequest<SessionKeepAliveSettings>("/extension/session-keepalive"),
  /** ADMIN only; 0 turns the keep-alive (and holding posts of signed-out accounts) off. */
  updateSessionKeepAlive: (intervalHours: number) => apiRequest<SessionKeepAliveSettings>("/extension/session-keepalive", { method: "PUT", body: { intervalHours } }),
  /** `skipAuthenticated`: bulk runs leave out accounts whose latest login check succeeded. */
  queueExtensionLoginChecks: (accountIds?: string[], verifyOnly = false, tryBoth = false, skipAuthenticated = false) => apiRequest<{ batchId: string; queued: number; skipped?: number }>("/extension/login-checks", { method: "POST", body: { accountIds, verifyOnly, tryBoth, ...(skipAuthenticated ? { skipAuthenticated: true } : {}) } }),
  aiProviders: () => apiRequest<AiProviderOption[]>("/ai/providers"),
  /** "Gợi ý bằng AI": campaign ideas for the chosen platforms (one AI request, nothing stored; up to about a minute). */
  suggestCampaigns: (input: { platformSlugs: string[]; hint?: string; aiProvider?: AiProviderId }) => apiRequest<{ suggestions: CampaignSuggestion[]; scored?: boolean }>("/ai/campaign-suggestions", {
    method: "POST", body: { platformSlugs: input.platformSlugs, ...(input.hint?.trim() ? { hint: input.hint.trim() } : {}), ...(input.aiProvider ? { aiProvider: input.aiProvider } : {}) },
  }),
  aiImageStatus: () => apiRequest<AiImageStatus>("/ai/image-status"),
  /** The reviewer and final approver models; null on older backends without AI roles (404), which have no approval gate. */
  async aiRoles(): Promise<AiRoles | null> {
    try {
      const raw = await apiRequest<{ reviewer?: unknown; approver?: unknown; approvalEnabled?: unknown } | null>("/ai/roles");
      const reviewer = mapAiRole(raw?.reviewer);
      const approver = mapAiRole(raw?.approver);
      return reviewer && approver ? { reviewer, approver, approvalEnabled: raw?.approvalEnabled === true } : null;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
  /** Starts (or restarts) the final AI approval of one draft; the variant list follows `aiApproval`. */
  requestVariantApproval: (variantId: string) => apiRequest<{ status: "running" }>(`/content-variants/${variantId}/ai-approval`, { method: "POST" }),
  /** Starts a new AI image for a draft variant; the variant's image status follows it. */
  regenerateVariantImage: (variantId: string, prompt?: string) => apiRequest<{ status: "generating" }>(`/content-variants/${variantId}/image`, { method: "POST", body: prompt?.trim() ? { prompt: prompt.trim() } : {} }),
  /** The post as its destination will show it (same rendering as publishing); unsaved edits can be passed in. */
  previewVariant: (variantId: string, input: { title?: string; body?: string; hashtags?: string[]; platformAccountId?: string }) => apiRequest<VariantPreview>(`/content-variants/${variantId}/preview`, { method: "POST", body: input }),
  /** Starts "Viết lại bằng AI" for one draft; the variant list follows `aiRevision`. */
  /** `notes`: the review points to fix ("Sửa theo khuyến nghị"); they replace the automatic review notes on the server. */
  rewriteVariant: (variantId: string, instruction?: string, notes?: string[]) => apiRequest<{ status: "generating" }>(`/content-variants/${variantId}/rewrite`, { method: "POST", body: { ...(instruction?.trim() ? { instruction: instruction.trim() } : {}), ...(notes ? { notes } : {}) } }),
  removeVariantImage: (variantId: string, mediaId: string) => apiRequest<{ removed: boolean }>(`/content-variants/${variantId}/image/${mediaId}`, { method: "DELETE" }),
  /** Adds an admin's note under a post (admins only, checked by the server); the variant list then returns it in `comments`. */
  async addVariantComment(variantId: string, body: string) { return mapComment(await apiRequest<RawComment>(`/content-variants/${variantId}/comments`, { method: "POST", body: { body } })); },
  deleteVariantComment: (variantId: string, commentId: string) => apiRequest<{ deleted: boolean }>(`/content-variants/${variantId}/comments/${commentId}`, { method: "DELETE" }),
  geminiKeys: () => apiRequest<GeminiKeysSettings>("/ai/gemini-keys"),
  updateGeminiKeys: (input: GeminiKeysUpdate) => apiRequest<GeminiKeysSettings>("/ai/gemini-keys", { method: "PUT", body: input }),
  chatIntegration: () => apiRequest<ChatIntegrationSettings>("/settings/chat-integration"),
  updateChatIntegration: (input: ChatIntegrationUpdate) => apiRequest<ChatIntegrationSettings>("/settings/chat-integration", { method: "PUT", body: input }),
  testChatIntegration: () => apiRequest<ChatTestResult>("/settings/chat-integration/test", { method: "POST" }),
  /** The brand profile the AI writes with (ADMIN); `suggested` is where the form starts when none is saved. */
  brandProfile: () => apiRequest<BrandProfileView>("/ai/brand-profile"),
  /** Saves the fields the form edits; the server keeps the reading languages already saved. */
  updateBrandProfile: (profile: BrandProfileContent) => apiRequest<BrandProfileView>("/ai/brand-profile", { method: "PUT", body: { profile } }),
  async platforms(params?: ListParams) { const raw = await apiList<RawPlatform>("/platforms", { query: { page: params?.page, limit: params?.limit, search: params?.search, group: params?.group, mode: params?.mode, availability: params?.availability, enabled: params?.enabled } }); return result(raw, raw.items.map(mapPlatform)); },
  async accounts(params?: ListParams) { const raw = await apiList<RawAccount>("/platform-accounts"); let items = raw.items.map(mapAccount); if (params?.platformId) items = items.filter((item) => item.platformId === params.platformId); return result(raw, filterItems(items, params, (item) => `${item.name} ${item.username ?? ""} ${item.platform?.name ?? ""}`, (item) => item.status)); },
  async createAccount(input: { platformSlug: string; name: string; username?: string; externalId?: string; settings?: Record<string, unknown>; credential?: Record<string, unknown>; enabled?: boolean }) { return mapAccount(await apiRequest<RawAccount>("/platform-accounts", { method: "POST", body: input })); },
  async updateAccountCredential(id: string, input: { credential: Record<string, unknown>; settings?: Record<string, unknown> }) { return mapAccount(await apiRequest<RawAccount>(`/platform-accounts/${id}/credential`, { method: "PUT", body: input })); },
  async updateAccountSettings(id: string, settings: Record<string, unknown>) { return mapAccount(await apiRequest<RawAccount>(`/platform-accounts/${id}/settings`, { method: "PUT", body: { settings } })); },
  async revokeBrowserSession(id: string) { return mapAccount(await apiRequest<RawAccount>(`/platform-accounts/${id}/browser-session`, { method: "DELETE" })); },
  async updateAccount(id: string, input: Pick<PlatformAccount, "enabled">) { return mapAccount(await apiRequest<RawAccount>(`/platform-accounts/${id}`, { method: "PATCH", body: input })); },
  testAccount: (id: string) => apiRequest<AccountConnectionTestResult>(`/platform-accounts/${id}/test`, { method: "POST" }),
  /** Deletes accounts with their login data and posting history (backend 1.22.0+); busy ones come back in `blocked`. */
  deleteAccounts: (ids: string[]) => apiRequest<AccountDeleteResult>("/platform-accounts/bulk-delete", { method: "POST", body: { ids } }),
  oauthProviders: () => apiRequest<Array<{ provider: string; platform?: string; status: string; callback?: string }>>("/oauth/providers"),
  async oauthStart(provider: string) { return apiRequest<{ authorizationUrl: string }>(`/oauth/${provider}/start`); },
  accountHealth: () => apiRequest<AccountHealth>("/account-health"),
  runAccountCheck: () => apiRequest<MaintenanceRun>("/account-health/check", { method: "POST" }),
  extensionDevices: () => apiRequest<ExtensionDevice[]>("/extension/devices"),
  /** Adds (or updates) one social through the same rules as a file row; only it is signed in. Empty optional fields are left out. */
  importOneExtensionAccount: (input: ImportOneAccountInput) => apiRequest<AccountImportResult>("/extension/accounts/import/one", {
    method: "POST", body: Object.fromEntries(Object.entries(input).filter(([, value]) => typeof value === "string" && value.trim() !== "")),
  }),
  importExtensionAccounts: (file: File, deviceId: string) => {
    const body = new FormData(); body.set("file", file); body.set("deviceId", deviceId);
    return apiRequest<AccountImportResult>("/extension/accounts/import", { method: "POST", body });
  },
  importApiAccounts: (file: File) => {
    const body = new FormData(); body.set("file", file);
    return apiRequest<ApiAccountImportResult>("/platform-accounts/import-api", { method: "POST", body });
  },
  createExtensionDevice: (name: string) => apiRequest<ExtensionDevice & { token: string }>("/extension/devices", { method: "POST", body: { name } }),
  revokeExtensionDevice: (id: string) => apiRequest<{ revoked: boolean }>(`/extension/devices/${id}`, { method: "DELETE" }),
  configureExtensionDelivery: (accountId: string, input: ExtensionDeliveryInput) => apiRequest<{ enabled: boolean }>(`/extension/accounts/${accountId}`, { method: "PUT", body: input }),
  configureExtensionSession: (accountId: string, input: ExtensionSessionInput) => apiRequest<{ deviceId: string; passwordConfigured: boolean; totpConfigured: boolean; sharedWith?: string[] }>(`/extension/accounts/${accountId}/session`, { method: "PUT", body: input }),
  requeueExtensionJob: (id: string) => apiRequest<{ queued: boolean }>(`/extension/jobs/${id}/requeue`, { method: "POST" }),
  async sources(params?: ListParams) { const raw = await apiList<RawSource>("/content-sources"); return result(raw, filterItems(raw.items.map(mapSource), params, (item) => `${item.name} ${item.url ?? ""}`, (item) => item.status)); },
  async createSource(input: { name: string; type: string; url?: string; content?: string }) { if (input.type === "MANUAL") return apiRequest<RawContent>("/contents", { method: "POST", body: { title: input.name, body: input.content, language: "vi" } }).then(mapContent); return apiRequest<RawSource>("/content-sources", { method: "POST", body: { name: input.name, type: input.type, url: input.url } }).then(mapSource); },
  syncSource: (id: string) => apiRequest<{ discovered: number; inserted: number; duplicates: number }>(`/content-sources/${id}/fetch`, { method: "POST" }),
  async sourceArticles(params?: ListParams) { const raw = await apiList<RawSourceArticle>("/source-articles", { query: { page: params?.page, limit: params?.limit, search: params?.search, status: params?.status, sourceId: params?.sourceId } }); const items = raw.items.map((item): SourceArticle => ({ id: item.id, sourceId: item.sourceId, title: item.title, description: item.description, canonicalUrl: item.canonicalUrl, author: item.author, publishedAt: item.publishedAt, tags: item.tags ?? [], status: item.status, errorMessage: item.errorMessage, createdAt: item.createdAt, source: item.source, content: item.content })); return result(raw, items); },
  async promoteSourceArticle(id: string) { return mapContent(await apiRequest<RawContent>(`/source-articles/${id}/promote`, { method: "POST" })); },
  async contents(params?: ListParams) { const raw = await apiList<RawContent>("/contents", { query: { page: params?.page, limit: params?.limit, search: params?.search, status: params?.status, sourceId: params?.sourceId, from: params?.from, to: params?.to } }); return result(raw, raw.items.map(mapContent)); },
  async content(id: string) { return mapContent(await apiRequest<RawContent>(`/contents/${id}`)); },
  async variants(contentId: string) { const raw = await apiList<RawVariant>("/content-variants", { query: { contentId } }); return result(raw, raw.items.map(mapVariant)); },
  async createVariant(input: { contentId: string; platformSlug: string; title?: string; body: string; hashtags?: string[] }) { return mapVariant(await apiRequest<RawVariant>("/content-variants", { method: "POST", body: input })); },
  async generateVariants(contentId: string, platforms?: string[], aiProvider?: AiProviderId) {
    let requested = platforms;
    if (requested === undefined) {
      const [platformResult, accountResult] = await Promise.all([
        resourcesService.platforms({ limit: 100 }),
        resourcesService.accounts({ status: "CONNECTED" }),
      ]);
      const enabledPlatformIds = new Set(platformResult.items.filter((item) => item.enabled).map((item) => item.id));
      requested = accountResult.items
        .filter((account) => account.enabled && account.status === "CONNECTED" && enabledPlatformIds.has(account.platformId))
        .map((account) => account.platform?.slug)
        .filter((slug): slug is string => Boolean(slug));
    }
    const slugs = [...new Set(requested.map((slug) => slug.trim().toLowerCase()).filter(Boolean))];
    if (!slugs.length) throw new Error("Chưa có tài khoản đích đã kết nối và đang bật để tạo biến thể AI.");
    if (slugs.length > 12) throw new Error("Mỗi lần chỉ có thể tạo tối đa 12 biến thể AI. Hãy tắt bớt tài khoản đích và thử lại.");
    const variants = await apiRequest<RawVariant[]>(`/contents/${contentId}/generate`, { method: "POST", body: { platforms: slugs, aiProvider } });
    return variants.map(mapVariant);
  },
  async updateVariant(id: string, input: Partial<ContentVariant>) { return mapVariant(await apiRequest<RawVariant>(`/content-variants/${id}`, { method: "PATCH", body: input })); },
  async approveVariant(id: string) { return mapVariant(await apiRequest<RawVariant>(`/content-variants/${id}/status`, { method: "PATCH", body: { status: "APPROVED" } })); },
  async campaigns(params?: ListParams) { const raw = await apiList<RawCampaign>("/campaigns"); return result(raw, filterItems(raw.items.map(mapCampaign), params, (item) => `${item.name} ${item.content?.title ?? ""}`, (item) => item.status)); },
  async createCampaign(input: { name: string; contentId: string; targets: Array<{ platformAccountId: string; contentVariantId: string }>; scheduledAt?: string; timezone: string }) { return mapCampaign(await apiRequest<RawCampaign>("/campaigns", { method: "POST", body: input })); },
  async automateCampaign(input: AutomateCampaignInput, idempotencyKey: string) {
    const raw = await apiRequest<RawAutomateCampaignResult>("/campaigns/automate", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: input,
    });
    return {
      ...raw,
      campaign: mapCampaign(raw.campaign),
      content: mapContent(raw.content),
    };
  },
  async publishCampaign(id: string) { const campaign = await apiRequest<RawCampaign>(`/campaigns/${id}/publish`, { method: "POST" }); return { campaign: mapCampaign(campaign), jobsCreated: campaign.targets?.flatMap((target) => target.publishJobs ?? []).length ?? 0 }; },
  /** Deletes an AI run from "Content đợi duyệt" (refused while writing, publishing or once a post is live). */
  deleteAiCampaign: (id: string) => apiRequest<{ deleted: boolean; contentRemoved: boolean }>(`/campaigns/${id}`, { method: "DELETE" }),
  async reviewAiCampaign(id: string, action: "approve" | "reject" | "retry-generation" | "restore", options?: { publishMode: "NOW" | "SCHEDULED"; scheduledAt?: string }) {
    return apiRequest<RawAutomateCampaignResult>(`/campaigns/${id}/${action}`, { method: "POST", ...(options ? { body: options } : {}) });
  },
  /** Decides or restores one platform draft without changing the other platforms. */
  async reviewAiVariant(campaignId: string, variantId: string, action: "approve" | "reject" | "restore", options?: { publishMode: "NOW" | "SCHEDULED"; scheduledAt?: string }) {
    return apiRequest<RawAutomateCampaignResult>(`/campaigns/${campaignId}/variants/${variantId}/${action}`, { method: "POST", ...(options ? { body: options } : {}) });
  },
  async aiReviewContents() {
    const raw = await apiList<RawCampaign>("/campaigns/ai-review");
    return result(raw, raw.items.map(mapCampaign));
  },
  async reviewExistingContent(contentId: string, input: { variantIds: string[]; platformAccountIds: string[]; publishMode: "NOW" | "SCHEDULED"; scheduledAt?: string }) {
    return apiRequest<RawAutomateCampaignResult>(`/campaigns/review-content/${contentId}`, { method: "POST", body: input });
  },
  async publishJobs(params?: ListParams) { const raw = await apiList<RawJob>("/publish-jobs", { query: { page: params?.page, limit: params?.limit, search: params?.search, status: params?.status, reviewState: params?.reviewState, from: params?.from, to: params?.to } }); return result(raw, raw.items.map(mapJob)); },
  async publishedPosts(params?: ListParams): Promise<ListResult<PublishedPost>> {
    const raw = await apiList<RawPublishedPost>("/published-posts", { query: params });
    return result(raw, raw.items.map((item) => ({
      id: item.id, publishJobId: item.publishJobId, url: item.url, publishedAt: item.publishedAt,
      title: item.job.target.contentVariant.title?.trim() || item.job.target.campaign.name,
      campaign: item.job.target.campaign,
      account: { id: item.platformAccount.id, name: item.platformAccount.name },
      platform: item.platformAccount.platform,
    })));
  },
  publishJobMetrics: (todayFrom: string, todayTo: string) => apiRequest<{ publishedToday: number; scheduled: number; processing: number; failed: number }>("/publish-jobs/metrics", { query: { todayFrom, todayTo } }),
  retryJob: (id: string) => apiRequest<{ queued: boolean }>(`/publish-jobs/${id}/retry`, { method: "POST" }),
  resumeBrowserJob: (id: string) => apiRequest<{ queued: boolean }>(`/publish-jobs/${id}/resume-browser`, { method: "POST" }),
  reconcileNotFound: (id: string) => apiRequest<{ queued: boolean }>(`/publish-jobs/${id}/reconcile-not-found`, { method: "POST", body: { confirmedNotFound: true } }),
  publishJobContent: (id: string) => apiRequest<PublishJobContent>(`/publish-jobs/${encodeURIComponent(id)}/manual-payload`),
  async manualPayload(id: string) {
    const value = await apiRequest<{
      title?: string | null;
      body: string;
      summary?: string | null;
      hashtags?: string[];
      cta?: string | null;
      canonicalUrl?: string | null;
      /** Company contact footer (backend 1.32.0+), null where the destination takes none. */
      footer?: string | null;
      media?: Array<{ type: string; url: string; altText?: string; mimeType?: string }>;
      openUrl?: string;
    }>(`/publish-jobs/${id}/manual-payload`);
    const media = value.media ?? [];
    const mediaText = media.map((item, index) => [
      `${item.type === "image" ? "Ảnh" : "Media"} ${index + 1}: ${item.url}`,
      item.altText ? `Alt text: ${item.altText}` : undefined,
    ].filter(Boolean).join("\n")).join("\n\n");
    return {
      content: [
        value.title,
        value.summary,
        value.body,
        value.hashtags?.map((tag) => `#${tag.replace(/^#/, "")}`).join(" "),
        value.cta,
        value.canonicalUrl ? `Nguồn: ${value.canonicalUrl}` : undefined,
        // Last line of the post itself; the media links below are notes for the operator.
        value.footer,
        mediaText,
      ].filter(Boolean).join("\n\n"),
      platformUrl: value.openUrl,
      media,
    };
  },
  markPublished: (id: string, input: { externalPostId: string; url?: string }) => apiRequest<{ published: boolean }>(`/publish-jobs/${id}/mark-published`, { method: "POST", body: input }),
  syncModeration: () => apiRequest<{ checked: number; published: number; notFound: number; unsupported: number; failed: number }>("/publish-jobs/moderation-sync", { method: "POST" }),
  async prompts(params?: ListParams) { const raw = await apiList<RawPrompt>("/prompts"); return result(raw, filterItems(raw.items.map((item): PromptTemplate => ({ id: item.id, platform: item.platform?.name ?? item.platform?.slug ?? "Global", platformSlug: item.platform?.slug ?? "global", name: item.name, systemPrompt: item.systemPrompt, userPrompt: item.userTemplate, version: item.version, active: item.active, updatedAt: item.updatedAt })), params, (item) => `${item.platform} ${item.name}`)); },
  async updatePrompt(id: string, input: Pick<PromptTemplate, "systemPrompt" | "userPrompt" | "active">) { const current = (await resourcesService.prompts()).items.find((item) => item.id === id); if (!current) throw new Error("Không tìm thấy prompt template."); const raw = await apiRequest<RawPrompt>("/prompts", { method: "POST", body: { platformSlug: current.platformSlug, name: current.name, systemPrompt: input.systemPrompt, userTemplate: input.userPrompt ?? "{{body}}", active: input.active } }); return { ...current, ...input, id: raw.id, version: raw.version, updatedAt: raw.updatedAt }; },
  async logs(params?: ListParams) { const raw = await apiList<RawAuditLog>("/logs/audit"); const items = raw.items.map((item): AuditLog => ({ id: item.id, action: item.action, resource: item.entityType, resourceId: item.entityId, actor: item.actor ? { name: item.actor.displayName ?? item.actor.email ?? "System", email: item.actor.email } : item.actorId ? { name: `User ${item.actorId.slice(0, 8)}` } : { name: "System" }, requestId: item.requestId ?? undefined, metadata: item.after ?? undefined, createdAt: item.createdAt })); return result(raw, filterItems(items, params, (item) => `${item.action} ${item.resource} ${item.resourceId ?? ""} ${item.actor?.name ?? ""}`, (item) => item.status ?? "")); },
  async publishLogs(params?: ListParams) { const raw = await apiList<RawPublishLog>("/logs/publish"); const items = raw.items.map((entry): PublishJob => ({ ...mapJob(entry.job), id: entry.id, attempt: entry.attemptNumber, status: entry.job.status, startedAt: entry.startedAt, finishedAt: entry.finishedAt, error: entry.errorCode ? { code: entry.errorCode, message: entry.errorMessage || "Publish attempt failed" } : null })); return result(raw, filterItems(items, params, (item) => `${item.platform} ${item.account} ${item.contentTitle}`, (item) => item.status)); },
  async media(params?: ListParams) { const raw = await apiList<RawMedia>("/media", { query: { page: params?.page, limit: params?.limit, contentId: params?.contentId, variantId: params?.variantId } }); return result(raw, raw.items.map(mapMedia)); },
  async uploadMedia(file: File, target: { contentId?: string; variantId?: string; altText?: string } = {}) { const body = new FormData(); body.set("file", file); if (target.contentId) body.set("contentId", target.contentId); if (target.variantId) body.set("variantId", target.variantId); if (target.altText?.trim()) body.set("altText", target.altText.trim()); return mapMedia(await apiRequest<RawMedia>("/media", { method: "POST", body })); },
  async settings() { const raw = await apiList<RawSetting>("/settings"); const byKey = new Map(raw.items.map((item) => [item.key, item.value])); const object = (value: unknown) => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; return { ai: object(byKey.get("ai")), storage: object(byKey.get("storage")), system: object(byKey.get("system")) } as SystemSettings; },
  async updateSettings(input: Partial<SystemSettings>) { await Promise.all(Object.entries(input).map(([key, value]) => apiRequest<RawSetting>(`/settings/${key}`, { method: "PUT", body: { value } }))); return resourcesService.settings(); },
};
