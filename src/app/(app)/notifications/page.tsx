import type { Metadata } from "next";
import Link from "next/link";
import {
  Bell,
  BellRing,
  CalendarClock,
  CheckCheck,
  CircleDollarSign,
  GitPullRequest,
  Info,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/data";
import {
  clearReadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/actions/notifications";
import { fromNow } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Notifikasi" };

const icons = {
  revision: MessageSquareText,
  approval: GitPullRequest,
  deadline: CalendarClock,
  invoice: CircleDollarSign,
  info: Info,
} as const;

export default async function NotificationsPage() {
  const { user } = await requireUser();
  const notifications = await getNotifications(user.id);
  const unread = notifications.filter((notification) => !notification.read_at).length;
  const hasRead = notifications.some((notification) => notification.read_at);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Notifikasi
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Revisi baru, persetujuan klien, dan pengingat deadline.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 ? (
            <form action={markAllNotificationsRead}>
              <SubmitButton variant="outline" pendingLabel="Menandai…">
                <CheckCheck />
                Tandai semua dibaca
              </SubmitButton>
            </form>
          ) : null}
          {hasRead ? (
            <form action={clearReadNotifications}>
              <SubmitButton variant="ghost" pendingLabel="Menghapus…">
                <Trash2 />
                Hapus yang dibaca
              </SubmitButton>
            </form>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <BellRing className="size-4" />
        {unread > 0 ? `${unread} belum dibaca` : "Semua notifikasi sudah dibaca"}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Belum ada notifikasi"
          description="Saat klien mengirim revisi atau menyetujui change request, notifikasinya muncul di sini."
          action={
            <Button asChild variant="outline">
              <Link href="/projects">Lihat proyek</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const Icon =
              icons[notification.type as keyof typeof icons] ?? Info;
            return (
              <Card
                key={notification.id}
                className={
                  notification.read_at ? "bg-card" : "border-pine-200 bg-pine-50/40"
                }
              >
                <CardContent className="flex gap-4 pt-5">
                  <span
                    className={
                      notification.read_at
                        ? "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"
                        : "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-pine-100 text-pine-700"
                    }
                  >
                    <Icon className="size-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{notification.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {fromNow(notification.created_at)}
                        </p>
                      </div>
                      {notification.read_at ? (
                        <Badge variant="secondary">Dibaca</Badge>
                      ) : (
                        <Badge variant="default">Baru</Badge>
                      )}
                    </div>

                    {notification.body ? (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {notification.body}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {notification.link ? (
                        <Button asChild size="sm" variant="outline">
                          <Link href={notification.link}>Buka</Link>
                        </Button>
                      ) : null}
                      {!notification.read_at ? (
                        <form action={markNotificationRead}>
                          <input
                            type="hidden"
                            name="notification_id"
                            value={notification.id}
                          />
                          <SubmitButton variant="ghost" pendingLabel="Menandai…">
                            Tandai dibaca
                          </SubmitButton>
                        </form>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
