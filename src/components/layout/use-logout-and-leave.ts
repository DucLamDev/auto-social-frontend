"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLogout } from "@/hooks/use-auth";

/** Signs out and goes to the login page (top bar user menu and the phone Menu). */
export function useLogoutAndLeave() {
  const logout = useLogout(); const router = useRouter();
  const leave = async () => { try { await logout.mutateAsync(); router.replace("/login"); } catch { toast.error("Không thể đăng xuất. Vui lòng thử lại."); } };
  return { leave, pending: logout.isPending };
}
