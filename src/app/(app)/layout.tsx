import { requireUser } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/data";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, workspace } = await requireUser();
  const unreadCount = await getUnreadNotificationCount(user.id);

  return (
    <AppShell
      user={{
        name: profile.full_name ?? user.email?.split("@")[0] ?? "Pengguna",
        email: user.email ?? "",
        avatarUrl: profile.avatar_url,
      }}
      workspaceName={workspace.name}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  );
}
