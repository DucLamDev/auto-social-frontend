"use client";

import { ChevronRight, CopyX, ExternalLink, Puzzle, KeyRound, Link2, LockKeyhole, LogIn, MonitorPlay, Plus, PlugZap, RefreshCw, Settings2, ShieldCheck, ShieldOff, Sparkles, TestTube2, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/auth/permission-gate";
import { PageHeader } from "@/components/layout/page-header";
import { PlatformMark } from "@/components/platforms/platform-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Label, Select, Switch } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { Table, TableWrap, Td, Th } from "@/components/ui/table";
import { Toolbar } from "@/components/ui/toolbar";
import { useCurrentUser } from "@/hooks/use-auth";
import { useIsPhone } from "@/hooks/use-media-query";
import { useAccounts, useExtensionLoginChecks, useInvalidate, useOAuthProviders, usePlatforms, useResourceMutation } from "@/hooks/use-resources";
import { cn, fromNow } from "@/lib/utils";
import { ApiError } from "@/services/api/errors";
import { resourcesService, type AccountConnectionTestResult } from "@/services/resources.service";
import type { Platform, PlatformAccount } from "@/types/domain";
import { BrowserLoginGuide } from "./browser-login-guide";
import { getPlatformAutomationLabel } from "./automation-status";
import { getBrowserConnectionErrorMessage, getTagPolicyWarning } from "./connection-test-feedback";
import { buildCredentialPayload, getCredentialConfig, getInitialCredentialValues, type CredentialValue } from "./credential-config";
import { isAutoRefreshPlatform, oauthProviderForPlatform, oauthProviderLabel, oauthProviderNote, readOAuthResult } from "./oauth";
import { canUseExtension, ExtensionDeliveryForm, ExtensionPanel, isExtensionAccount } from "./extension-panel";
import { ExtensionSessionForm } from "./extension-session-form";
import { ExtensionLoginCheckPanel } from "./extension-login-check-panel";
import { SessionKeepAliveCard } from "./session-keepalive-card";
import { keepAliveNote } from "./session-keepalive";
import { AccountImportModal } from "./account-import-modal";
import { ApiImportModal } from "./api-import-modal";
import { accountChannel, accountConnectionState, cannotPostAutomatically, chromeSession, countConnectionStates, extensionSetupMessage, isChromeBound, isSelectedExtensionAccount, type AccountChannel, type ConnectionState } from "./extension-account-state";
import { AddExtensionAccountModal } from "./add-extension-account-modal";
import { AccountBulkBar, DeleteAccountsDialog } from "./account-bulk-actions";
import { accountIdentity, duplicateGroups, extraDuplicates } from "./account-bulk";
import { ExtensionConnectionHelpModal } from "./extension-connection-help-modal";
import { extensionConnectionHelp } from "./extension-connection-help";

interface CredentialTarget { platform: Pick<Platform, "id" | "slug" | "name"> & Partial<Pick<Platform, "connectorKey" | "mode" | "defaultSettings">>; account?: PlatformAccount }

const DESTINATION_PAGE_SIZE = 8;
const TABS: Array<{ value: AccountChannel; label: string; short: string; hint: string }> = [
  { value: "extension", label: "Đăng bằng tiện ích Chrome", short: "Qua Chrome", hint: "Social đăng qua Chrome đã đăng nhập: nhập file, thêm từng social, kiểm tra đăng nhập." },
  { value: "api", label: "Đăng qua API", short: "Qua API", hint: "Social đăng qua API, OAuth hoặc bàn giao thủ công: kết nối bằng key / đăng nhập một lần." },
];
const CONNECTION_FILTERS: Array<{ value: ConnectionState; label: string; short: string; dot: string }> = [
  { value: "connected", label: "Đã kết nối · có thể đăng", short: "Đã kết nối", dot: "bg-emerald-500" },
  { value: "needs_action", label: "Cần thao tác", short: "Cần thao tác", dot: "bg-amber-500" },
  { value: "authenticated", label: "Đã đăng nhập · chưa cấu hình đăng", short: "Đã đăng nhập", dot: "bg-teal-500" },
  { value: "running", label: "Đang kết nối", short: "Đang kết nối", dot: "bg-sky-500" },
];

function hostOf(value: unknown) {
  try { return new URL(String(value)).host; } catch { return "—"; }
}

function showSuccessfulConnectionTest(result: AccountConnectionTestResult, message: string) {
  toast.success(message);
  const tagPolicyWarning = getTagPolicyWarning(result);
  if (tagPolicyWarning) toast.warning(tagPolicyWarning, { duration: 12_000 });
}

function CredentialAccountForm({ target, onClose, onBrowserLogin, onExtensionConfigure }: { target: CredentialTarget; onClose: () => void; onBrowserLogin: (account: PlatformAccount) => void; onExtensionConfigure: (account: PlatformAccount) => void }) {
  const config = getCredentialConfig(target.platform);
  const hasExtensionFlow = typeof target.platform.defaultSettings?.extensionFlowId === "string";
  const canCreateWithExtension = !target.account && target.platform.mode !== "OFFICIAL_API"
    && (hasExtensionFlow || target.platform.connectorKey === "discourse" || target.platform.slug === "discourse");
  const [delivery, setDelivery] = useState(hasExtensionFlow ? "extension" : "connector");
  const useExtension = canCreateWithExtension && delivery === "extension";
  const [accountName, setAccountName] = useState(target.account?.name ?? "");
  const [username, setUsername] = useState(target.account?.username ?? "");
  const [values, setValues] = useState<Record<string, CredentialValue>>(() => config
    ? getInitialCredentialValues(config, target.account?.settings)
    : {});
  const invalidate = useInvalidate();
  const save = useResourceMutation(async (input: { credential?: Record<string, unknown>; settings: Record<string, unknown> }) => {
    if (target.account) {
      if (config?.requiresCredential === false) {
        return resourcesService.updateAccountSettings(target.account.id, input.settings);
      }
      return resourcesService.updateAccountCredential(target.account.id, {
        credential: input.credential ?? {},
        settings: input.settings,
      });
    }
    return resourcesService.createAccount({
      platformSlug: target.platform.slug,
      name: accountName.trim(),
      username: username.trim() || undefined,
      ...(input.credential && Object.keys(input.credential).length ? { credential: input.credential } : {}),
      settings: input.settings,
      enabled: true,
    });
  }, ["accounts", "platforms"]);
  const verify = useResourceMutation((id: string) => resourcesService.testAccount(id), ["accounts"]);

  if (!config) return <p className="text-sm text-danger">Connector này chưa khai báo credential form.</p>;
  const visibleFields = useExtension ? [] : config.fields;
  const busy = save.isPending || verify.isPending;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      if (!target.account && accountName.trim().length < 2) throw new Error("Tên tài khoản cần ít nhất 2 ký tự.");
      if (useExtension) {
        const account = await save.mutateAsync({ settings: { delivery: "extension" } });
        toast.success("Đã tạo tài khoản. Chọn trang tạo chủ đề để bật tiện ích Chrome.");
        onClose();
        onExtensionConfigure(account);
        return;
      }
      const payload = buildCredentialPayload(config, values, {
        includeEmptySettings: Boolean(target.account),
      });
      const account = await save.mutateAsync(payload);
      if (config.browserAssisted) {
        await invalidate("accounts");
        toast.success(target.account ? "Đã lưu cấu hình Playwright mà không thay đổi session." : "Đã tạo tài khoản Playwright. Hoàn tất bước đăng nhập để kích hoạt.");
        onClose();
        if (!target.account || account.status !== "CONNECTED") onBrowserLogin(account);
        return;
      }
      toast.success(config.requiresCredential === false
        ? "Đã lưu điểm đến bàn giao thủ công. Đang kiểm tra trạng thái…"
        : "Credential đã được mã hóa và lưu. Đang kiểm tra kết nối…");
      try {
        const result = await verify.mutateAsync(account.id);
        if (!result.ok) throw new Error(result.message || "Connector không hỗ trợ kiểm tra tự động.");
        showSuccessfulConnectionTest(result, `Kết nối thành công${result.accountName ? `: ${result.accountName}` : ""}`);
        onClose();
      } catch (error) {
        await invalidate("accounts");
        toast.error(`Credential đã lưu nhưng test thất bại: ${error instanceof Error ? error.message : "không xác định"}`);
        onClose();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể lưu credential");
    }
  };

  return <form className="space-y-5" onSubmit={(event) => void submit(event)}>
    {canCreateWithExtension && <div><Label htmlFor="account-delivery">Phương thức đăng</Label><Select id="account-delivery" value={delivery} onChange={(event) => setDelivery(event.target.value)} disabled={busy}><option value="extension">Tiện ích Chrome (không cần API Key)</option>{target.platform.mode !== "MANUAL" && <option value="connector">{target.platform.connectorKey === "discourse" ? "API Discourse" : "Playwright"}</option>}</Select></div>}
    <div className="flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-xs leading-5 text-indigo-900"><LockKeyhole className="mt-0.5 size-4 shrink-0" /><p>{useExtension ? "Tiện ích đăng trực tiếp trên diễn đàn bằng phiên đã đăng nhập trong Chrome của bạn. Không cần API Key hoặc mật khẩu. Bước tiếp theo chọn trang tạo chủ đề và chế độ tự bấm Đăng." : <>{config.description}{config.requiresCredential === false && !config.browserAssisted ? " Không cần API key, token hoặc credential giả." : config.browserAssisted ? " Bạn tự hoàn tất đăng nhập, 2FA hoặc CAPTCHA trong cửa sổ Chromium khi helper mở." : " Secret chỉ được gửi một chiều và không bao giờ được API trả lại."}</>}</p></div>
    {target.account ? <div className="rounded-xl border border-border bg-slate-50 p-4"><p className="text-xs font-bold">{target.account.name}</p><p className="mt-1 text-[11px] text-muted">{config.browserAssisted ? "Chỉ cập nhật cấu hình adapter bên dưới. Session trình duyệt đã mã hóa được giữ nguyên; dùng nút đăng nhập/kết nối lại ở danh sách tài khoản khi cần." : config.requiresCredential === false ? "Cập nhật cấu hình điểm đến; không có secret nào được yêu cầu." : "Có thể sửa connector settings bên dưới. Secret cũ không được tải về, vì vậy cần nhập lại đầy đủ credential."}</p></div> : <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="credential-account-name">Tên hiển thị</Label><Input id="credential-account-name" required minLength={2} value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder={`${config.title} · Marketing`} /></div><div><Label htmlFor="credential-account-username">Username (tuỳ chọn)</Label><Input id="credential-account-username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="account_handle" /></div></div>}
    <div className="grid gap-4 sm:grid-cols-2">{visibleFields.map((field) => {
      const value = values[field.key] ?? "";
      if (field.type === "checkbox") return <div key={field.key} className="flex items-center justify-between gap-4 rounded-xl border border-border p-3 sm:col-span-2"><div><p className="text-sm font-semibold">{field.label}</p>{field.help && <p className="mt-1 text-xs text-muted">{field.help}</p>}</div><Switch checked={Boolean(value)} onChange={(checked) => setValues((current) => ({ ...current, [field.key]: checked }))} label={field.label} /></div>;
      if (field.type === "select") return <div key={field.key}><Label htmlFor={`credential-${field.key}`}>{field.label}</Label><Select id={`credential-${field.key}`} required={field.required} value={String(value)} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select>{field.help && <p className="mt-1 text-[11px] text-muted">{field.help}</p>}</div>;
      const wide = field.key.toLowerCase().includes("token") || field.key.toLowerCase().includes("password") || field.key === "webhookUrl";
      return <div key={field.key} className={wide ? "sm:col-span-2" : undefined}><Label htmlFor={`credential-${field.key}`}>{field.label}</Label><Input id={`credential-${field.key}`} type={field.type} required={field.required} autoComplete={field.type === "password" ? "new-password" : "off"} value={String(value)} placeholder={field.placeholder} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />{field.help && <p className="mt-1 text-[11px] text-muted">{field.help}</p>}</div>;
    })}</div>
    {!target.account && <p className="text-[11px] leading-5 text-muted">{useExtension
      ? "Username chỉ để nhận diện tài khoản. Bài được đăng bằng tài khoản đang đăng nhập trong Chrome đã ghép nối."
      : config.browserAssisted
      ? "Sau khi tạo account, sao chép lệnh đăng nhập Playwright từ thông báo hoặc danh sách tài khoản. Account chỉ chuyển CONNECTED sau khi session được lưu và kiểm tra thành công."
      : config.requiresCredential === false
      ? "Sau khi lưu, hệ thống kiểm tra cấu hình bàn giao và đánh dấu điểm đến sẵn sàng. Bài viết vẫn cần bạn xác nhận trên trang đích."
      : "Tên, username và settings không phải secret. Credential được lưu riêng bằng AES-256-GCM. Sau khi lưu, hệ thống gọi endpoint test thật; chỉ test thành công mới chuyển tài khoản sang CONNECTED."}</p>}
    <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Huỷ</Button><Button type="submit" loading={busy}><ShieldCheck className="size-4" />{useExtension ? "Tạo & cấu hình tiện ích" : config.browserAssisted ? target.account ? "Lưu cấu hình" : "Tạo & tiếp tục đăng nhập" : "Lưu & kiểm tra"}</Button></div>
  </form>;
}

export function AccountsView({ initialTab = "extension" }: { initialTab?: AccountChannel } = {}) {
  const [tab, setTab] = useState<AccountChannel>(initialTab);
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [accountScope, setAccountScope] = useState("selected");
  const [connectionFilter, setConnectionFilter] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [connectOpen, setConnectOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [apiImportOpen, setApiImportOpen] = useState(false);
  const [destinationSearch, setDestinationSearch] = useState("");
  const [automaticPage, setAutomaticPage] = useState(1);
  const [browserPage, setBrowserPage] = useState(1);
  const [manualPage, setManualPage] = useState(1);
  const [helpAccount, setHelpAccount] = useState<PlatformAccount | null>(null);
  const isPhone = useIsPhone();
  /** Phones: the account whose details sheet is open (looked up again on every refresh). */
  const [sheetAccountId, setSheetAccountId] = useState<string | null>(null);
  const [extensionPage, setExtensionPage] = useState(1);
  const [credentialTarget, setCredentialTarget] = useState<CredentialTarget | null>(null);
  const [browserLoginAccount, setBrowserLoginAccount] = useState<PlatformAccount | null>(null);
  const [browserSessionRevokeTarget, setBrowserSessionRevokeTarget] = useState<PlatformAccount | null>(null);
  const [extensionTarget, setExtensionTarget] = useState<PlatformAccount | null>(null);
  const [sessionTarget, setSessionTarget] = useState<PlatformAccount | null>(null);
  // Ticked rows; bulk actions apply to the ticked rows still shown by the filters.
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [deleteTargets, setDeleteTargets] = useState<PlatformAccount[]>([]);
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const isAdmin = useCurrentUser().data?.role === "ADMIN";
  const query = useAccounts({ limit: 100 });
  const refetchAccounts = query.refetch;
  const loginChecks = useExtensionLoginChecks();
  const checksByAccount = new Map((loginChecks.data ?? []).map(row => [row.id, row.check]));
  const postingByAccount = new Map((loginChecks.data ?? []).map(row => [row.id, row.posting]));
  const keepAliveByAccount = new Map((loginChecks.data ?? []).map(row => [row.id, row.keepAlive ?? null]));
  // "Test" and turning an account on log in when Chrome has no session yet (saved password
  // first, then Google). There is no "check everything" button: one mis-click signed every
  // account in again. Only "Tôi đã đăng nhập · Kiểm tra" in the help stays session-only.
  const testChrome = useResourceMutation((ids: string[]) => resourcesService.queueExtensionLoginChecks(ids, false, true), ["extension-login-checks", "accounts"]);
  const platforms = usePlatforms({ limit: 100 });
  const providers = useOAuthProviders();
  const update = useResourceMutation(({ id, enabled }: { id: string; enabled: boolean }) => resourcesService.updateAccount(id, { enabled }), ["accounts"]);
  const test = useResourceMutation((id: string) => resourcesService.testAccount(id), ["accounts"]);
  const revokeBrowserSession = useResourceMutation((id: string) => resourcesService.revokeBrowserSession(id), ["accounts"]);
  const setPublishMode = useResourceMutation(({ id, publishImmediately }: { id: string; publishImmediately: boolean }) => resourcesService.updateAccountSettings(id, { publishImmediately }), ["accounts"]);
  const readyProviders = new Set((providers.data ?? []).filter((provider) => provider.status === "READY").map((provider) => provider.provider));
  const everyAccount = query.data?.items ?? [];
  const tabCounts = { extension: everyAccount.filter(account => accountChannel(account) === "extension").length, api: everyAccount.filter(account => accountChannel(account) === "api").length };
  // Each tab lists its own accounts; filters and counts below apply within the tab.
  const allAccounts = everyAccount.filter(account => accountChannel(account) === tab);
  const selectedCount = allAccounts.filter(isSelectedExtensionAccount).length;
  const checkStatusOf = (item: PlatformAccount) => checksByAccount.get(item.id)?.status;
  const inScope = (item: PlatformAccount) => !selectedCount || accountScope === "all" || isSelectedExtensionAccount(item);
  const matchesPlatform = (item: PlatformAccount) => !platformId || item.platformId === platformId;
  // A successful login that only lacks a posting destination has its own filter
  // ("Đã đăng nhập · chưa cấu hình đăng"); it is not listed as needing action.
  const matchesConnection = (item: PlatformAccount) => !connectionFilter || accountConnectionState(item, checkStatusOf(item)) === connectionFilter;
  const matchesSearch = (item: PlatformAccount) => `${item.name} ${item.username ?? ""} ${item.platform?.name ?? ""}`.toLowerCase().includes(search.toLowerCase());
  // Same platform, site and username (or name): probably the same social account added twice.
  const duplicateIds = new Set(duplicateGroups(allAccounts).flat().map(item => item.id));
  const matchesDuplicate = (item: PlatformAccount) => !duplicatesOnly || duplicateIds.has(item.id);
  const filtered = allAccounts.filter(item => inScope(item) && matchesPlatform(item) && matchesConnection(item) && matchesSearch(item) && matchesDuplicate(item));
  // Copies of one account are listed next to each other.
  const items = duplicatesOnly ? [...filtered].sort((a, b) => accountIdentity(a).localeCompare(accountIdentity(b))) : filtered;
  const selectedItems = items.filter(item => selectedIds.has(item.id));
  const allShownSelected = items.length > 0 && selectedItems.length === items.length;
  const duplicateCount = allAccounts.filter(item => duplicateIds.has(item.id) && inScope(item) && matchesPlatform(item) && matchesConnection(item) && matchesSearch(item)).length;
  // Each filter counts what it would show with the other filters kept as they are.
  const connectionCounts = countConnectionStates(allAccounts.filter(item => inScope(item) && matchesPlatform(item) && matchesSearch(item) && matchesDuplicate(item)), checkStatusOf);
  const platformCounts = new Map<string, number>();
  for (const item of allAccounts) if (inScope(item) && matchesConnection(item) && matchesSearch(item) && matchesDuplicate(item)) platformCounts.set(item.platformId, (platformCounts.get(item.platformId) ?? 0) + 1);
  const platformTotal = [...platformCounts.values()].reduce((sum, count) => sum + count, 0);
  const catalogPlatforms = useMemo(() => platforms.data?.items ?? [], [platforms.data?.items]);
  // Platforms that have matching accounts come first; the rest keep catalogue order.
  const platformOptions = [...catalogPlatforms].sort((a, b) => Number(platformCounts.has(b.id)) - Number(platformCounts.has(a.id)));
  // Every catalogue platform: adding an account switches a disabled platform on (backend 1.15.0).
  const configurablePlatforms = useMemo(() => catalogPlatforms.filter((platform) => getCredentialConfig(platform)), [catalogPlatforms]);
  const normalizedDestinationSearch = destinationSearch.trim().toLowerCase();
  const matchingPlatforms = configurablePlatforms.filter((platform) => !normalizedDestinationSearch
    || `${platform.name} ${platform.slug}`.toLowerCase().includes(normalizedDestinationSearch));
  const extensionPlatforms = matchingPlatforms.filter((platform) => typeof platform.defaultSettings?.extensionFlowId === "string");
  const otherPlatforms = matchingPlatforms.filter((platform) => typeof platform.defaultSettings?.extensionFlowId !== "string");
  const automaticPlatforms = otherPlatforms.filter((platform) => ["OFFICIAL_API", "COMPATIBLE_API"].includes(platform.mode));
  const browserPlatforms = otherPlatforms.filter((platform) => platform.mode === "BROWSER_ASSISTED");
  const manualPlatforms = otherPlatforms.filter((platform) => platform.mode === "MANUAL");
  const automaticTotalPages = Math.ceil(automaticPlatforms.length / DESTINATION_PAGE_SIZE);
  const browserTotalPages = Math.ceil(browserPlatforms.length / DESTINATION_PAGE_SIZE);
  const manualTotalPages = Math.ceil(manualPlatforms.length / DESTINATION_PAGE_SIZE);
  const visibleAutomaticPlatforms = automaticPlatforms.slice((automaticPage - 1) * DESTINATION_PAGE_SIZE, automaticPage * DESTINATION_PAGE_SIZE);
  const visibleBrowserPlatforms = browserPlatforms.slice((browserPage - 1) * DESTINATION_PAGE_SIZE, browserPage * DESTINATION_PAGE_SIZE);
  const visibleManualPlatforms = manualPlatforms.slice((manualPage - 1) * DESTINATION_PAGE_SIZE, manualPage * DESTINATION_PAGE_SIZE);

  useEffect(() => {
    if (loginChecks.data?.some(row => row.check)) void refetchAccounts();
  }, [loginChecks.data, refetchAccounts]);

  // The tab is kept in the address (?tab=api) so a reload or a shared link opens it again.
  const chooseTab = (next: AccountChannel) => {
    setTab(next);
    setPlatformId(""); setConnectionFilter(""); setDuplicatesOnly(false); setSelectedIds(new Set());
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  };

  useEffect(() => {
    const outcome = readOAuthResult(window.location.search);
    if (!outcome) return;
    if (outcome.ok) toast.success(outcome.message);
    else toast.error(outcome.message, { duration: 15_000 });
    window.history.replaceState({}, "", window.location.pathname);
  }, []);

  const testConnection = async (account: PlatformAccount) => {
    try {
      if (isChromeBound(account)) {
        const result = await testChrome.mutateAsync([account.id]);
        toast.success(result.queued ? "Đã giao Chrome kiểm tra đăng nhập; trạng thái sẽ tự cập nhật." : "Tài khoản đang chờ hoặc đang được Chrome kiểm tra.");
        return false;
      }
      const response = await test.mutateAsync(account.id);
      if (response.ok) showSuccessfulConnectionTest(response, `Kết nối hoạt động tốt${response.accountName ? `: ${response.accountName}` : ""}`);
      else toast.warning(response.message || "Connector cần thao tác thủ công");
      await query.refetch();
      if (response.ok && account.platform?.mode === "BROWSER_ASSISTED") setBrowserLoginAccount(null);
      return response.ok;
    } catch (error) {
      if (account.platform?.mode === "BROWSER_ASSISTED") {
        toast.warning(getBrowserConnectionErrorMessage(error), { duration: 12_000 });
        setBrowserLoginAccount(account);
      } else {
        toast.error(error instanceof Error ? error.message : "Kiểm tra thất bại");
      }
      await query.refetch();
      return false;
    }
  };
  const connect = async (provider: string) => {
    try {
      const { authorizationUrl } = await resourcesService.oauthStart(provider);
      window.location.assign(authorizationUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể bắt đầu OAuth");
    }
  };
  const confirmBrowserSessionRevoke = async () => {
    if (!browserSessionRevokeTarget) return;
    try {
      await revokeBrowserSession.mutateAsync(browserSessionRevokeTarget.id);
      await query.refetch();
      toast.success("Đã thu hồi session Playwright", {
        description: "Tài khoản và cấu hình điểm đến vẫn được giữ nguyên. Cần đăng nhập lại trước khi tự đăng.",
      });
      setBrowserSessionRevokeTarget(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast.warning("Session đang được một tác vụ đăng nhập hoặc đăng bài sử dụng. Đợi tác vụ kết thúc rồi thử thu hồi lại.");
      } else {
        toast.error(error instanceof Error ? error.message : "Không thể thu hồi session Playwright");
      }
    }
  };
  const openCredential = (target: CredentialTarget) => {
    setConnectOpen(false);
    setCredentialTarget(target);
  };
  const toggleSelected = (id: string, checked: boolean) => setSelectedIds(current => {
    const next = new Set(current);
    if (checked) next.add(id); else next.delete(id);
    return next;
  });
  const toggleAllShown = (checked: boolean) => setSelectedIds(current => {
    const next = new Set(current);
    for (const item of items) if (checked) next.add(item.id); else next.delete(item.id);
    return next;
  });
  // Ticks every copy except the best one of each group, and shows all of them.
  const selectExtraDuplicates = () => {
    const extras = extraDuplicates(allAccounts, item => accountConnectionState(item, checkStatusOf(item)));
    setAccountScope("all"); setPlatformId(""); setConnectionFilter(""); setSearch(""); setDuplicatesOnly(true);
    setSelectedIds(new Set(extras.map(item => item.id)));
    toast.info(`Đã chọn ${extras.length} bản thừa, mỗi nhóm giữ lại tài khoản tốt nhất. Xem lại rồi bấm Xoá.`);
  };
  const forgetDeleted = (ids: string[]) => setSelectedIds(current => new Set([...current].filter(id => !ids.includes(id))));

  const destinationCards = (destinations: Platform[], kind: "api" | "browser" | "manual" | "extension") => <div className="grid gap-2 sm:grid-cols-2">
    {destinations.map((platform) => <button
      type="button"
      key={platform.id}
      onClick={() => openCredential({ platform })}
      className="flex items-center gap-3 rounded-xl border border-border p-3 text-left transition hover:border-indigo-200 hover:bg-indigo-50"
    >
      <PlatformMark slug={platform.slug} name={platform.name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-bold">{platform.name}</span>
        <span className="block truncate text-[10px] text-muted" title={kind === "extension" ? "Cấu hình luồng Chrome riêng" : getPlatformAutomationLabel(platform)}>{kind === "extension" ? "Chrome · chuyên mục và tag riêng" : getPlatformAutomationLabel(platform)}</span>
      </span>
      {kind === "extension" ? <Puzzle className="size-4 text-indigo-500" /> : kind === "manual" ? <ExternalLink className="size-4 text-slate-400" /> : kind === "browser" ? <MonitorPlay className="size-4 text-slate-400" /> : <KeyRound className="size-4 text-slate-400" />}
    </button>)}
  </div>;

  /** One account's cells (status, connection, last check, switch, actions): the desktop table row and the phone sheet. */
  const accountRow = (account: PlatformAccount) => {
    const platform = catalogPlatforms.find((item) => item.id === account.platformId) ?? account.platform;
    const config = getCredentialConfig(platform);
    const viaExtension = isExtensionAccount(account);
    const chromeBound = isChromeBound(account);
    const loginCheck = checksByAccount.get(account.id);
    const connectionHelp = extensionConnectionHelp(account, loginCheck ?? undefined);
    const restricted = typeof account.settings?.extensionSetup === "object" && account.settings.extensionSetup !== null && "status" in account.settings.extensionSetup && account.settings.extensionSetup.status === "ACCESS_RESTRICTED";
    const chromeStatus = restricted ? "NEEDS_ACTION" : loginCheck?.status === "AUTHENTICATED" ? viaExtension && account.enabled && account.status === "CONNECTED" ? "CONNECTED" : "AUTHENTICATED" : loginCheck?.status ?? "CHROME_BOUND";
    const setupMessage = extensionSetupMessage(account, postingByAccount.get(account.id));
    const manual = platform?.mode === "MANUAL" && !viaExtension && !chromeBound;
    const browserAssisted = platform?.mode === "BROWSER_ASSISTED" && !viaExtension && !chromeBound;
    const oauthProvider = oauthProviderForPlatform(account.platform?.slug);
    const canReconnectOAuth = Boolean(oauthProvider && readyProviders.has(oauthProvider));
    const autoRefresh = account.oauthConfigured && isAutoRefreshPlatform(account.platform?.slug);
    // Blogger, Tumblr and dev.to can save drafts instead of publishing; the connector publishes unless this is false.
    const draftCapable = ["blogger", "tumblr", "devto"].includes(account.platform?.slug ?? "");
    const publishImmediately = account.settings?.publishImmediately !== false;
    // Session keep-alive: when Chrome visits the account next, and its posts held until it signs in again.
    const keepAlive = chromeBound ? keepAliveByAccount.get(account.id) : null;
    const nextVisit = keepAliveNote(keepAlive);
    return {
      badge: chromeBound ? chromeStatus : account.status,
      status: <><Badge value={chromeBound ? chromeStatus : account.status} />{chromeBound && <p className="mt-1 max-w-52 text-[10px] leading-4 text-muted" title={loginCheck?.message ?? undefined}>{restricted ? connectionHelp.reason : loginCheck?.message ?? "Đã gán hồ sơ Chrome; cần kiểm tra phiên đăng nhập."}</p>}{keepAlive?.heldPosts ? <p className="mt-1 text-[11px] font-semibold text-amber-700 max-sm:text-xs">{keepAlive.heldPosts} bài chờ đăng nhập lại</p> : null}{browserAssisted && <p className="mt-1 max-w-40 text-[10px] leading-4 text-muted">{account.status === "CONNECTED" ? "Session sẵn sàng cho worker" : account.browserSessionConfigured ? "Cần làm mới và kiểm tra session" : "Chưa lưu session đăng nhập"}</p>}</>,
      connection: <>{viaExtension || chromeBound ? <><span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600"><Puzzle className="size-3.5 text-indigo-600" />Tiện ích Chrome</span><p className="mt-1 max-w-48 text-[10px] text-muted" title={String(account.settings?.extensionTargetUrl ?? "")}>{viaExtension ? `${hostOf(account.settings?.extensionTargetUrl)} · ${account.settings?.extensionAutoSubmit === false ? "chờ bạn bấm Đăng" : "tự bấm Đăng"}` : setupMessage}</p>{chromeBound && chromeSession(account).provider === "google" && <p className="mt-1 max-w-48 break-all text-[10px] text-muted">Google · {String(chromeSession(account).loginUsername ?? "")}</p>}</> : <><span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">{manual ? <ExternalLink className="size-3.5 text-violet-600" /> : browserAssisted ? <MonitorPlay className="size-3.5 text-indigo-600" /> : account.oauthConfigured ? <Link2 className="size-3.5 text-sky-600" /> : <KeyRound className="size-3.5 text-amber-600" />}{manual ? "Bàn giao thủ công" : browserAssisted ? "Playwright" : account.oauthConfigured ? "OAuth" : account.credential ? "Credential" : "Chưa cấu hình"}</span><p className="mt-1 text-[10px] text-muted">{manual ? "Không lưu API key/token" : browserAssisted ? account.credential ? "Session đã mã hóa" : "Chưa đăng nhập trình duyệt" : autoRefresh ? "Token tự gia hạn" : account.oauthToken?.expiresAt ? `Hết hạn ${fromNow(account.oauthToken.expiresAt)}` : account.credential?.expiresAt ? `Hết hạn ${fromNow(account.credential.expiresAt)}` : account.credential?.status ?? (account.oauthConfigured ? "Token đã mã hóa" : "—")}</p>{draftCapable && <PermissionGate allow={["ADMIN"]} fallback={<p className="mt-1 text-[10px] text-muted">{publishImmediately ? "Đăng ngay" : "Lưu nháp"}</p>}><label className="mt-1.5 flex items-center gap-2 text-[10px] font-semibold text-slate-600"><Switch checked={publishImmediately} disabled={setPublishMode.isPending} label={`Đăng ngay trên ${account.name}`} onChange={(value) => void setPublishMode.mutateAsync({ id: account.id, publishImmediately: value }).then(() => toast.success(value ? "Bài mới sẽ được đăng ngay" : "Bài mới sẽ được lưu nháp để bạn duyệt")).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Có lỗi"))} />{publishImmediately ? "Đăng ngay" : "Lưu nháp"}</label></PermissionGate>}</>}</>,
      lastCheck: <>{fromNow(chromeBound ? loginCheck?.finishedAt : account.lastCheckedAt)}{nextVisit && <span className={cn("mt-0.5 block text-[11px] max-sm:text-xs", keepAlive?.failing ? "text-amber-700" : "text-muted")}>{nextVisit}</span>}</>,
      enabled: <PermissionGate allow={["ADMIN"]} fallback={<Badge value={account.enabled ? "ACTIVE" : "INACTIVE"} />}><Switch checked={account.enabled} disabled={update.isPending || (!account.enabled && chromeBound && !viaExtension)} label={`Bật ${account.name}`} onChange={(enabled) => void update.mutateAsync({ id: account.id, enabled }).then(async () => {
            if (enabled && chromeBound) await testChrome.mutateAsync([account.id]);
            toast.success(enabled && chromeBound ? "Đã bật và giao Chrome kiểm tra kết nối" : "Đã cập nhật");
          }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Có lỗi"))} />{chromeBound && !viaExtension && <p className="mt-1 max-w-36 text-[10px] text-muted">{cannotPostAutomatically(account, postingByAccount.get(account.id)) ? "Khoá: chưa có luồng đăng" : "Bật được khi đã kết nối"}</p>}</PermissionGate>,
      actions: <>
            {chromeBound && <PermissionGate allow={["ADMIN"]}><Button variant="ghost" size="sm" onClick={() => setHelpAccount(account)}>Hướng dẫn kết nối</Button></PermissionGate>}
            <PermissionGate allow={chromeBound ? ["ADMIN"] : ["ADMIN", "EDITOR"]}>{(!browserAssisted || account.browserSessionConfigured === true) && <Button variant="ghost" size="sm" loading={chromeBound ? testChrome.isPending : test.isPending} onClick={() => void testConnection(account)}><TestTube2 className="size-4" />Test</Button>}</PermissionGate>
            <PermissionGate allow={["ADMIN"]}>{platform && canUseExtension({ platform }) && (!chromeBound || viaExtension || typeof platform.defaultSettings?.extensionFlowId === "string") && <Button variant={viaExtension ? "secondary" : "ghost"} size="sm" onClick={() => setExtensionTarget(account)}><Puzzle className="size-4" />Tiện ích</Button>}</PermissionGate>
            <PermissionGate allow={["ADMIN"]}>{(viaExtension || Boolean(account.settings?.extensionLoginTarget)) && <Button variant="secondary" size="sm" onClick={() => setSessionTarget(account)}>Phiên Chrome / 2FA</Button>}</PermissionGate>
            <PermissionGate allow={["ADMIN"]}>{viaExtension || chromeBound ? null : browserAssisted ? <>
              {config && platform && <Button variant="ghost" size="sm" onClick={() => openCredential({ platform, account })}><Settings2 className="size-4" />Cấu hình</Button>}
              <Button variant="secondary" size="sm" onClick={() => setBrowserLoginAccount(account)}><LogIn className="size-4" />{account.status === "CONNECTED" ? "Đăng nhập lại" : account.browserSessionConfigured ? "Kết nối lại" : "Đăng nhập"}</Button>
              {account.browserSessionConfigured === true && <Button variant="danger" size="sm" onClick={() => setBrowserSessionRevokeTarget(account)}><ShieldOff className="size-4" />Thu hồi session</Button>}
            </> : canReconnectOAuth && oauthProvider ? <Button variant={account.status === "CONNECTED" ? "ghost" : "secondary"} size="sm" onClick={() => void connect(oauthProvider)}><Link2 className="size-4" />Kết nối lại</Button> : config && !manual && platform ? <Button variant="secondary" size="sm" onClick={() => openCredential({ platform, account })}><KeyRound className="size-4" />Credential</Button> : account.status !== "CONNECTED" ? <Button variant="secondary" size="sm" onClick={() => setConnectOpen(true)}><ExternalLink className="size-4" />Reconnect</Button> : null}</PermissionGate>
          
      </>,
    };
  };

  return <div className="animate-enter">
    <PageHeader eyebrow="Destinations" title="Tài khoản" description="Mọi social ở một nơi: tab tiện ích Chrome và tab API. Mỗi tab tạo nội dung hàng loạt và tự đăng lên các social của tab đó." action={<div className="flex flex-wrap gap-2">
      <Link href={`/campaigns?automate=1&channel=${tab}`} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white max-sm:min-h-11"><Sparkles className="size-4" />Tạo nội dung hàng loạt & đăng</Link>
      <PermissionGate allow={["ADMIN"]}>{tab === "extension" ? <>
        <Button variant="secondary" onClick={() => setAddOpen(true)}><Plus className="size-4" />Thêm social</Button>
        <Button variant="secondary" onClick={() => setImportOpen(true)}><Upload className="size-4" />Nhập file tài khoản</Button>
        <Button variant="secondary" onClick={() => setConnectOpen(true)} title="Tạo tài khoản theo luồng đăng Chrome rồi tự chọn trang đăng, chuyên mục, tag (Chrome đã đăng nhập sẵn)"><Link2 className="size-4" />Kết nối / cấu hình</Button>
      </> : <>
        <Button variant="secondary" onClick={() => setConnectOpen(true)}><Link2 className="size-4" />Kết nối tài khoản API</Button>
        <Button variant="secondary" onClick={() => setApiImportOpen(true)}><KeyRound className="size-4" />Nhập file cấu hình API</Button>
      </>}</PermissionGate>
    </div>} />
    <div role="tablist" aria-label="Cách đăng bài" className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {TABS.map(item => <button key={item.value} type="button" role="tab" id={`accounts-tab-${item.value}`} aria-selected={tab === item.value} aria-controls="accounts-tab-panel" onClick={() => chooseTab(item.value)}
        className={cn("inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition sm:px-4 sm:text-sm", tab === item.value ? "border-primary bg-primary-soft text-primary" : "border-border bg-white text-slate-600 hover:bg-slate-50")}>
        {item.value === "extension" ? <Puzzle className="size-4 shrink-0" /> : <KeyRound className="size-4 shrink-0" />}<span className="sm:hidden">{item.short}</span><span className="hidden sm:inline">{item.label}</span>
        <span className={cn("ml-auto min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] tabular-nums sm:ml-0", tab === item.value ? "bg-white text-primary" : "bg-slate-100 text-slate-700")}>{tabCounts[item.value]}</span>
      </button>)}
    </div>
    {/* Phones leave the tab hint out: the page description already names both tabs, and the list starts higher. */}
    <p className="-mt-3 mb-4 text-xs text-muted max-sm:hidden">{TABS.find(item => item.value === tab)?.hint}</p>
    <AccountImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    <AddExtensionAccountModal open={addOpen} onClose={() => setAddOpen(false)} />
    <ApiImportModal open={apiImportOpen} onClose={() => setApiImportOpen(false)} />
    <div role="tabpanel" id="accounts-tab-panel" aria-labelledby={`accounts-tab-${tab}`}>
    {/*
      * Phones: the list comes first. The Chrome devices card and the login-check summary follow it: pairing is done
      * on the computer running Chrome, and each row already shows when an account cannot post.
      */}
    {tab === "extension" && !isPhone && <><ExtensionPanel /><SessionKeepAliveCard /><ExtensionLoginCheckPanel /></>}
    <Card className="overflow-hidden">
      <Toolbar search={search} onSearch={setSearch} searchPlaceholder="Tìm tài khoản…" activeFilters={[platformId, connectionFilter].filter(Boolean).length} filters={<>
        {selectedCount > 0 && <Select aria-label="Phạm vi tài khoản" value={accountScope} onChange={event => setAccountScope(event.target.value)}><option value="selected">{selectedCount} tài khoản đã chọn</option><option value="all">Toàn bộ tài khoản ({allAccounts.length})</option></Select>}
        <Select aria-label="Lọc nền tảng" className="w-56" value={platformId} onChange={(event) => setPlatformId(event.target.value)}><option value="">Mọi nền tảng ({platformTotal})</option>{platformOptions.map((platform) => <option value={platform.id} key={platform.id}>{platform.name} ({platformCounts.get(platform.id) ?? 0})</option>)}</Select>
        <Select aria-label="Lọc trạng thái kết nối" value={connectionFilter} onChange={event => setConnectionFilter(event.target.value)}><option value="">Mọi trạng thái ({connectionCounts.total})</option>{CONNECTION_FILTERS.map(filter => <option key={filter.value} value={filter.value}>{filter.label} ({connectionCounts[filter.value]})</option>)}</Select>
      </>} end={<Button variant="ghost" size="sm" className="max-sm:size-11 max-sm:px-0" onClick={() => void query.refetch()}><RefreshCw className="size-4" /><span className="max-sm:sr-only">Refresh</span></Button>} />
      {query.isSuccess && allAccounts.length > 0 && <div role="group" aria-label="Số tài khoản theo trạng thái kết nối" className="no-scrollbar relative flex gap-2 overflow-x-auto border-b border-border px-3 py-3 sm:flex-wrap sm:px-4 [&>*]:shrink-0">
        {[{ value: "", label: "Tất cả", short: "Tất cả", dot: "bg-slate-400", count: connectionCounts.total }, ...CONNECTION_FILTERS.map(filter => ({ ...filter, count: connectionCounts[filter.value] }))].map(chip => {
          const active = connectionFilter === chip.value;
          return <button key={chip.value || "all"} type="button" aria-pressed={active} title={chip.label} onClick={() => setConnectionFilter(chip.value)} className={cn("inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition max-sm:min-h-11 max-sm:text-[13px]", active ? "border-primary bg-primary-soft text-primary" : "border-border bg-white text-slate-600 hover:bg-slate-50 max-sm:font-medium")}>
            <span aria-hidden className={cn("size-2 rounded-full", chip.dot)} />{chip.short}{" "}<span className={cn("min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] tabular-nums", active ? "bg-white text-primary" : "bg-slate-100 text-slate-700")}>{chip.count}</span>{" "}<span className="sr-only">tài khoản</span>
          </button>;
        })}
        {duplicateIds.size > 0 && <>
          <button type="button" aria-pressed={duplicatesOnly} title="Cùng nền tảng, cùng trang và cùng username (hoặc tên): có thể đã thêm hai lần" onClick={() => setDuplicatesOnly(value => !value)} className={cn("inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition max-sm:min-h-11 max-sm:text-[13px]", duplicatesOnly ? "border-amber-400 bg-amber-50 text-amber-900" : "border-border bg-white text-slate-600 hover:bg-slate-50 max-sm:font-medium")}>
            <CopyX aria-hidden className="size-3.5 text-amber-600" />Có thể trùng{" "}<span className={cn("min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] tabular-nums", duplicatesOnly ? "bg-white text-amber-900" : "bg-slate-100 text-slate-700")}>{duplicateCount}</span>{" "}<span className="sr-only">tài khoản</span>
          </button>
          {isAdmin && <Button variant="ghost" size="sm" onClick={selectExtraDuplicates} title="Mỗi nhóm trùng giữ lại tài khoản đã kết nối / có nhiều bài nhất, chọn các bản còn lại">Chọn bản thừa để xoá</Button>}
        </>}
      </div>}
      {isAdmin && selectedItems.length > 0 && <AccountBulkBar selected={selectedItems} onClear={() => setSelectedIds(new Set())} onDelete={setDeleteTargets} />}
      {query.isPending ? <div className="p-5"><TableSkeleton /></div> : query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : items.length === 0 && allAccounts.length > 0 ? <EmptyState title="Không có tài khoản khớp bộ lọc" description="Đổi nền tảng, trạng thái hoặc từ khoá tìm để xem các tài khoản khác." action={<Button variant="secondary" onClick={() => { setPlatformId(""); setConnectionFilter(""); setSearch(""); setDuplicatesOnly(false); }}>Bỏ lọc</Button>} /> : items.length === 0 ? tab === "extension"
        ? <EmptyState title="Chưa có social đăng bằng tiện ích" description="Nhập file tài khoản hoặc thêm từng social; Chrome đã ghép nối sẽ đăng nhập thử từng social mới." action={<PermissionGate allow={["ADMIN"]}><Button onClick={() => setAddOpen(true)}><Plus className="size-4" />Thêm social</Button></PermissionGate>} />
        : <EmptyState title="Chưa có tài khoản đăng qua API" description="Kết nối bằng OAuth, API key hoặc thêm điểm đến bàn giao thủ công." action={<PermissionGate allow={["ADMIN"]}><Button onClick={() => setConnectOpen(true)}><PlugZap className="size-4" />Kết nối tài khoản API</Button></PermissionGate>} /> : isPhone ? <>
        {isAdmin && <label className="flex min-h-11 cursor-pointer items-center border-b border-border pr-4 text-[13px] font-medium text-muted"><span className="flex size-11 shrink-0 items-center justify-center"><input type="checkbox" className="size-4 accent-indigo-600" checked={allShownSelected} ref={element => { if (element) element.indeterminate = selectedItems.length > 0 && !allShownSelected; }} onChange={event => toggleAllShown(event.target.checked)} /></span>Chọn cả {items.length} tài khoản đang hiện</label>}
        <ul aria-label="Danh sách tài khoản" className="divide-y divide-border">{items.map((account) => <li key={account.id} className={cn("flex items-center pr-1", selectedIds.has(account.id) && "bg-indigo-50/40", !isAdmin && "pl-4")}>
        {isAdmin && <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center"><input type="checkbox" className="size-4 accent-indigo-600" aria-label={`Chọn ${account.name}`} checked={selectedIds.has(account.id)} onChange={event => toggleSelected(account.id, event.target.checked)} /></label>}
        <button type="button" aria-haspopup="dialog" onClick={() => setSheetAccountId(account.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-3 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          <PlatformMark slug={account.platform?.slug} name={account.platform?.name ?? "Platform"} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5"><span className="truncate text-sm font-semibold text-foreground">{account.name}</span>{!account.enabled && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Đang tắt</span>}</span>
            <span className="mt-0.5 block truncate text-xs text-muted">{account.platform?.name ?? "—"}{account.username ? ` · @${account.username}` : ""}</span>
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5"><Badge value={accountRow(account).badge} />{duplicateIds.has(account.id) && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">Có thể trùng</span>}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-slate-500" />
        </button>
      </li>)}</ul>
        {/* Room for the selection bar that floats above the bottom bar, so it never covers the last rows. */}
        {isAdmin && selectedItems.length > 0 && <div aria-hidden className="h-28" />}
      </> : <TableWrap><Table><thead><tr>{isAdmin && <Th className="w-12 pr-0"><label className="flex size-11 cursor-pointer items-center justify-center"><input type="checkbox" className="size-4 accent-indigo-600" aria-label="Chọn mọi tài khoản đang hiện" checked={allShownSelected} ref={element => { if (element) element.indeterminate = selectedItems.length > 0 && !allShownSelected; }} onChange={event => toggleAllShown(event.target.checked)} /></label></Th>}<Th>Nền tảng / tài khoản</Th><Th>Trạng thái</Th><Th>Kiểu kết nối</Th><Th>Kiểm tra gần nhất</Th><Th>Đang bật</Th><Th className="text-right">Thao tác</Th></tr></thead><tbody>{items.map((account) => {
        const row = accountRow(account);
        return <tr key={account.id} className={cn("group hover:bg-slate-50/70", selectedIds.has(account.id) && "bg-indigo-50/40")}>
          {isAdmin && <Td className="w-12 pr-0"><label className="flex size-11 cursor-pointer items-center justify-center"><input type="checkbox" className="size-4 accent-indigo-600" aria-label={`Chọn ${account.name}`} checked={selectedIds.has(account.id)} onChange={event => toggleSelected(account.id, event.target.checked)} /></label></Td>}
          <Td><div className="flex items-center gap-3"><PlatformMark slug={account.platform?.slug} name={account.platform?.name ?? "Platform"} /><div><p className="font-bold text-foreground">{account.name}{duplicateIds.has(account.id) && <span className="ml-2 inline-flex rounded-full bg-amber-50 px-2 py-0.5 align-middle text-[10px] font-semibold text-amber-800" title="Cùng nền tảng, cùng trang và cùng username với tài khoản khác">Có thể trùng</span>}</p><p className="mt-0.5 text-xs text-muted">{account.platform?.name ?? "—"}{account.username ? ` · @${account.username}` : ""}</p></div></div></Td>
          <Td>{row.status}</Td>
          <Td>{row.connection}</Td>
          <Td className="text-xs">{row.lastCheck}</Td>
          <Td>{row.enabled}</Td>
          <Td><div className="flex flex-wrap justify-end gap-1">{row.actions}
            {isAdmin && <Button variant="ghost" size="sm" aria-label={`Xoá ${account.name}`} title="Xoá tài khoản" className="text-danger hover:bg-red-50 hover:text-danger" onClick={() => setDeleteTargets([account])}><Trash2 className="size-4" /></Button>}
          </div></Td>
        </tr>;
      })}</tbody></Table></TableWrap>}
    </Card>
    {tab === "extension" && isPhone && <div className="mt-5"><ExtensionPanel /><SessionKeepAliveCard /><ExtensionLoginCheckPanel /></div>}
    </div>

    <ExtensionConnectionHelpModal account={helpAccount} check={helpAccount ? checksByAccount.get(helpAccount.id) ?? undefined : undefined} onClose={() => setHelpAccount(null)} onSession={setSessionTarget} onDelivery={setExtensionTarget} />

    <Modal open={connectOpen} onClose={() => setConnectOpen(false)} title={tab === "api" ? "Kết nối tài khoản đăng qua API" : "Kết nối / cấu hình điểm đến"} description={tab === "api" ? "Chọn nền tảng để kết nối bằng OAuth, API key, Playwright hoặc bàn giao thủ công. Nền tảng đang tắt được bật khi thêm tài khoản." : "Tạo tài khoản theo luồng đăng bằng tiện ích Chrome rồi cấu hình trang đăng. Muốn Chrome tự đăng nhập bằng mật khẩu / Google thì dùng Thêm social."} className="max-w-3xl">
      <div className="space-y-7">
        <div><Label htmlFor="destination-search">Tìm điểm đến</Label><Input id="destination-search" value={destinationSearch} onChange={(event) => { setDestinationSearch(event.target.value); setAutomaticPage(1); setBrowserPage(1); setManualPage(1); setExtensionPage(1); }} placeholder="NGINX, Caddy, DirectAdmin…" /></div>
        {tab === "extension" && extensionPlatforms.length > 0 && <section>
          <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Luồng đăng bằng tiện ích Chrome</h3>
          <p className="mb-3 text-xs leading-5 text-muted">Mỗi nền tảng có trang đăng và cấu hình riêng. Chọn nhiều tài khoản trong cùng chiến dịch để chạy tối đa 3 nền tảng song song. Giữ Chrome mở và đăng nhập sẵn các tài khoản.</p>
          {destinationCards(extensionPlatforms.slice((extensionPage - 1) * DESTINATION_PAGE_SIZE, extensionPage * DESTINATION_PAGE_SIZE), "extension")}
          <Pagination page={extensionPage} totalPages={Math.ceil(extensionPlatforms.length / DESTINATION_PAGE_SIZE)} total={extensionPlatforms.length} onPage={setExtensionPage} />
        </section>}
        {tab === "api" && <>
        <section><h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Đăng nhập một lần (OAuth chính thức)</h3><p className="mb-3 text-xs leading-5 text-muted">Bấm Kết nối, đăng nhập trên trang của nền tảng và cấp quyền. Hệ thống lưu token đã mã hoá; không cần dán token thủ công.</p>{providers.isPending ? <TableSkeleton rows={2} /> : providers.isError ? <ErrorState compact error={providers.error} onRetry={() => void providers.refetch()} /> : <div className="grid gap-3 sm:grid-cols-2">{providers.data.map((provider) => { const providerPlatform = provider.platform || provider.provider; const ready = provider.status === "READY"; return <div key={provider.provider} className="flex items-center gap-3 rounded-xl border border-border p-4"><PlatformMark slug={providerPlatform} name={providerPlatform} /><div className="min-w-0 flex-1"><p className="text-sm font-bold">{oauthProviderLabel(provider.provider)}</p><p className="mt-1 text-[11px] text-muted">{oauthProviderNote(provider.provider, provider.status)}</p>{!ready && <Badge value={provider.status} className="mt-2" />}</div>{ready && <Button size="sm" className="shrink-0" onClick={() => void connect(provider.provider)}><Link2 className="size-4" />Kết nối</Button>}</div>; })}</div>}</section>
        <section>
          <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Kênh tự động qua API</h3>
          <p className="mb-3 text-xs leading-5 text-muted">Các nền tảng dùng chung connector (ví dụ Discourse hoặc Mastodon) tự nhận đúng form và URL mặc định của cộng đồng.</p>
          {platforms.isPending ? <TableSkeleton rows={3} /> : platforms.isError ? <ErrorState compact error={platforms.error} onRetry={() => void platforms.refetch()} /> : automaticPlatforms.length ? <>{destinationCards(visibleAutomaticPlatforms, "api")}<Pagination page={automaticPage} totalPages={automaticTotalPages} total={automaticPlatforms.length} onPage={setAutomaticPage} /></> : <p className="rounded-xl bg-slate-50 p-4 text-xs text-muted">Không tìm thấy kênh API phù hợp.</p>}
        </section>
        <section>
          <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Tự động bằng Playwright</h3>
          <p className="mb-3 text-xs leading-5 text-muted">Đăng nhập một lần bằng browser helper. Worker tái sử dụng session đã mã hóa và tự dừng nếu gặp đăng nhập, 2FA, CAPTCHA hoặc giao diện thay đổi.</p>
          {platforms.isPending ? <TableSkeleton rows={2} /> : platforms.isError ? <ErrorState compact error={platforms.error} onRetry={() => void platforms.refetch()} /> : browserPlatforms.length ? <>{destinationCards(visibleBrowserPlatforms, "browser")}<Pagination page={browserPage} totalPages={browserTotalPages} total={browserPlatforms.length} onPage={setBrowserPage} /></> : <p className="rounded-xl bg-slate-50 p-4 text-xs text-muted">Chưa có adapter Playwright nào đã được kiểm thử.</p>}
        </section>
        <section>
          <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Kênh bàn giao thủ công</h3>
          <p className="mb-3 text-xs leading-5 text-muted">AI vẫn tạo nội dung riêng cho từng kênh. Hệ thống mở trang đích, cho sao chép payload và chờ bạn xác nhận đã đăng; không yêu cầu credential giả.</p>
          {platforms.isPending ? <TableSkeleton rows={3} /> : platforms.isError ? <ErrorState compact error={platforms.error} onRetry={() => void platforms.refetch()} /> : manualPlatforms.length ? <>{destinationCards(visibleManualPlatforms, "manual")}<Pagination page={manualPage} totalPages={manualTotalPages} total={manualPlatforms.length} onPage={setManualPage} /></> : <p className="rounded-xl bg-slate-50 p-4 text-xs text-muted">Không tìm thấy kênh thủ công phù hợp.</p>}
        </section>
        </>}
        {tab === "extension" && (platforms.isPending ? <TableSkeleton rows={2} /> : platforms.isError ? <ErrorState compact error={platforms.error} onRetry={() => void platforms.refetch()} /> : !extensionPlatforms.length && <p className="rounded-xl bg-slate-50 p-4 text-xs text-muted">Không tìm thấy luồng đăng Chrome phù hợp.</p>)}
        <div className="flex gap-3 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" /><p>Frontend không đọc lại hoặc hiển thị secret đã lưu. Kênh thủ công chỉ lưu URL bàn giao công khai.</p></div>
      </div>
    </Modal>
    <Modal
      open={Boolean(credentialTarget)}
      onClose={() => setCredentialTarget(null)}
      title={credentialTarget?.account ? `Cập nhật ${getCredentialConfig(credentialTarget.platform)?.title ?? "credential"}` : `Thêm ${getCredentialConfig(credentialTarget?.platform)?.title ?? "tài khoản"}`}
      description={credentialTarget?.account
        ? credentialTarget.platform.mode === "BROWSER_ASSISTED"
          ? "Chỉ sửa cấu hình adapter; session mã hóa không bị thay thế và ứng dụng không yêu cầu mật khẩu social."
          : credentialTarget.platform.mode === "MANUAL"
            ? "Cập nhật điểm đến bàn giao; không cần API key hoặc token."
            : "Secret cũ không được tải về; form này thay toàn bộ credential payload."
        : credentialTarget?.platform.defaultSettings?.extensionFlowId
          ? "Tạo tài khoản và cấu hình luồng Chrome riêng cho diễn đàn này."
          : credentialTarget?.platform.mode === "MANUAL"
          ? "Tạo điểm đến bàn giao thủ công, không cần API key hoặc token."
          : credentialTarget?.platform.mode === "BROWSER_ASSISTED"
            ? "Tạo account rồi đăng nhập bằng Playwright helper; không nhập mật khẩu social vào ứng dụng."
            : credentialTarget?.platform.connectorKey === "discourse" || credentialTarget?.platform.slug === "discourse"
              ? "Chọn đăng bằng tiện ích Chrome hoặc kết nối bằng API Key của diễn đàn."
              : "Tạo account, lưu credential mã hóa, rồi test connector."}
      className="max-w-2xl"
    >
      {credentialTarget && <CredentialAccountForm key={`${credentialTarget.platform.slug}:${credentialTarget.account?.id ?? "new"}`} target={credentialTarget} onClose={() => setCredentialTarget(null)} onBrowserLogin={setBrowserLoginAccount} onExtensionConfigure={setExtensionTarget} />}
    </Modal>
    <Modal open={Boolean(sessionTarget)} onClose={() => setSessionTarget(null)} title={`Phiên Chrome / 2FA · ${sessionTarget?.name ?? ""}`} description="Gán đúng hồ sơ Chrome, thông tin đăng nhập và TOTP cho tài khoản này." className="max-w-xl">
      {sessionTarget && <ExtensionSessionForm key={sessionTarget.id} account={sessionTarget} onClose={() => setSessionTarget(null)} />}
    </Modal>
    <Modal open={Boolean(extensionTarget)} onClose={() => setExtensionTarget(null)} title={`Tiện ích Chrome · ${extensionTarget?.name ?? ""}`} description="Cấu hình luồng đăng bài. Với nhiều tài khoản hoặc tự đăng nhập, mở Phiên Chrome / 2FA sau khi lưu." className="max-w-xl">
      {extensionTarget && <ExtensionDeliveryForm key={extensionTarget.id} account={extensionTarget} onClose={() => setExtensionTarget(null)} />}
    </Modal>
    {/* Phones: everything the desktop row shows (status, connection, last check, switch, actions) in one sheet. */}
    {(() => {
      const account = sheetAccountId ? allAccounts.find((item) => item.id === sheetAccountId) : undefined;
      const row = account ? accountRow(account) : null;
      return <Modal open={Boolean(account)} onClose={() => setSheetAccountId(null)} title={account?.name ?? ""} description={account ? `${account.platform?.name ?? "—"}${account.username ? ` · @${account.username}` : ""}` : undefined}>
        {account && row && <div className="space-y-4">
          <dl className="divide-y divide-border rounded-2xl border border-border">
            <div className="px-4 py-3"><dt className="mb-1.5 text-xs font-semibold text-muted">Trạng thái</dt><dd className="[&_p]:max-w-none [&_p]:text-xs">{row.status}</dd></div>
            <div className="px-4 py-3"><dt className="mb-1.5 text-xs font-semibold text-muted">Kết nối</dt><dd className="[&_p]:max-w-none [&_p]:text-xs">{row.connection}</dd></div>
            <div className="flex items-center justify-between gap-3 px-4 py-3"><dt className="text-xs font-semibold text-muted">Kiểm tra gần nhất</dt><dd className="text-sm">{row.lastCheck}</dd></div>
            <div className="flex items-start justify-between gap-3 px-4 py-3"><dt className="pt-0.5 text-xs font-semibold text-muted">Đang bật</dt><dd className="flex flex-col items-end text-right [&_p]:max-w-none">{row.enabled}</dd></div>
          </dl>
          {/* One look for every action here (in the table row they mix ghost and outlined buttons). */}
          <div className="grid gap-2 [&>.text-danger]:border-transparent [&>.text-danger]:text-danger [&>button]:h-12 [&>button]:justify-start [&>button]:border [&>button]:border-border [&>button]:px-4 [&>button]:text-foreground">
            {row.actions}
            {isAdmin && <Button variant="danger" onClick={() => { setSheetAccountId(null); setDeleteTargets([account]); }}><Trash2 className="size-4" />Xoá tài khoản</Button>}
          </div>
        </div>}
      </Modal>;
    })()}
    <DeleteAccountsDialog accounts={deleteTargets} onClose={() => setDeleteTargets([])} onDeleted={forgetDeleted} />
    <BrowserLoginGuide
      account={browserLoginAccount}
      busy={test.isPending}
      onClose={() => setBrowserLoginAccount(null)}
      onVerify={testConnection}
    />
    <ConfirmDialog
      open={Boolean(browserSessionRevokeTarget)}
      title="Thu hồi session Playwright đã mã hóa"
      description={`Session trình duyệt của “${browserSessionRevokeTarget?.name ?? "tài khoản"}” sẽ bị xóa khỏi kho credential. Tài khoản, cấu hình adapter, lịch sử chiến dịch và bài đăng không bị xóa. Mọi job mới sẽ dừng cho đến khi bạn đăng nhập lại bằng helper.`}
      confirmLabel="Thu hồi session"
      busy={revokeBrowserSession.isPending}
      danger
      onClose={() => setBrowserSessionRevokeTarget(null)}
      onConfirm={confirmBrowserSessionRevoke}
    />
  </div>;
}
