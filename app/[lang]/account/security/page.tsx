import { SessionsManager } from "@/components/account/SessionsManager";
import { requireSession } from "@/lib/account";
import { getI18n } from "@/lib/i18n/server";
import { DATE_LOCALE } from "@/lib/i18n/config";
import { listSessions } from "@/lib/auth-wp";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t("Security") };
}

export default async function SecurityPage() {
  const session = await requireSession();
  const { t, locale } = await getI18n();
  const list = await listSessions(session.customerId);
  const fmt = new Intl.DateTimeFormat(DATE_LOCALE[locale], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
  const when = (unix: number) => fmt.format(new Date(unix * 1000));
  return (
    <section aria-label={t("Security")} className="flex flex-col gap-6">
      <h2 className="m-0 font-display text-[clamp(30px,3.4vw,44px)] font-normal">{t("Security")}</h2>
      <p className="m-0 max-w-[560px] text-[15px] font-light text-body">
        {t("These devices are signed in to your account. You sign in with an emailed code, so there is no password to protect. Sign out any device you do not recognise.")}
      </p>
      {list === null ? (
        <p className="m-0 text-[15px] text-body">{t("We could not load your devices right now. Please try again in a moment.")}</p>
      ) : (
        <SessionsManager
          current={session.sid}
          devices={[...list]
            .sort((a, b) => b.last_used - a.last_used)
            .map((s) => ({ sid: s.sid, label: s.label, ip: s.ip, signedIn: when(s.created), lastUsed: when(s.last_used) }))}
        />
      )}
    </section>
  );
}
