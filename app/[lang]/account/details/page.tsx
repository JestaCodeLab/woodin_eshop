import { ProfileForm } from "@/components/account/ProfileForm";
import { requireSession } from "@/lib/account";
import { getI18n } from "@/lib/i18n/server";
import { customerNames, getCustomer } from "@/lib/customers";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t("Account details") };
}

export default async function DetailsPage() {
  const session = await requireSession();
  const { t } = await getI18n();
  const customer = await getCustomer(session.customerId).catch(() => null);
  const { first, last } = customer ? customerNames(customer) : { first: "", last: "" };
  return (
    <section aria-label={t("Account details")} className="flex flex-col gap-7">
      <h2 className="m-0 font-display text-[clamp(30px,3.4vw,44px)] font-normal">{t("Account details")}</h2>
      {customer ? (
        <ProfileForm initial={{ firstName: first, lastName: last, phone: customer.billing?.phone ?? "", email: session.email }} />
      ) : (
        <p className="m-0 text-[15px] text-body">{t("We could not load your details right now. Please try again in a moment.")}</p>
      )}
    </section>
  );
}
