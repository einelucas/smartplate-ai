// app/subscribe/page.tsx
"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { availablePlans } from "@/lib/plans";
import toast, { Toaster } from "react-hot-toast";
import { ArrowLeft, Check, ShieldCheck, FlaskConical, Sparkles } from "lucide-react";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import BetaPlanSection from "@/components/BetaPlanSection";
import styles from "./subscribe.module.css";

type SubscribeResponse = { url: string };
type SubscribeError = { error: string };

const subscribeToPlan = async ({
  planType,
  userId,
  email,
}: {
  planType: string;
  userId: string;
  email: string;
}): Promise<SubscribeResponse> => {
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ planType, userId, email }),
  });

  if (!res.ok) {
    const errorData: SubscribeError = await res.json();
    throw new Error(errorData.error || "Algo deu errado.");
  }

  return res.json();
};

function formatExpiryDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function CurrentPlanBanner() {
  const { data } = useSubscriptionStatus();
  if (!data?.premium.isPremium) return null;

  const isBeta = data.premium.source === "BETA_CODE";

  return (
    <div className={styles.currentPlan}>
      <span className={styles.currentIcon}>
        {isBeta ? <FlaskConical size={18} /> : <Sparkles size={18} />}
      </span>
      <div className="min-w-0">
        <p className={styles.currentTitle}>{isBeta ? "Premium Beta ativo" : "Premium ativo"}</p>
        <p className={styles.currentDetail}>
          {isBeta && data.premium.expiresAt
            ? `Acesso até ${formatExpiryDate(data.premium.expiresAt)}`
            : "Sua assinatura está ativa."}
        </p>
      </div>
    </div>
  );
}

export default function SubscribePage() {
  const { user } = useUser();
  const router = useRouter();
  const [selected, setSelected] = useState("mes");

  const userId = user?.id;
  const email = user?.emailAddresses?.[0]?.emailAddress || "";

  const mutation = useMutation<SubscribeResponse, Error, { planType: string }>({
    mutationFn: async ({ planType }) => {
      if (!userId) throw new Error("Usuário não autenticado.");
      return subscribeToPlan({ planType, userId, email });
    },
    onMutate: () => {
      toast.success("Redirecionando para o pagamento...", { id: "subscribe" });
    },
    onSuccess: (data) => {
      toast.success("Redirecionando para o checkout!", { id: "subscribe" });
      window.location.href = data.url;
    },
    onError: (error) => {
      toast.error(error.message || "Algo deu errado.", { id: "subscribe" });
    },
  });

  const handleSubscribe = (planType: string) => {
    if (!userId) {
      router.push("/sign-up");
      return;
    }
    mutation.mutate({ planType });
  };

  return (
    <main className={styles.page}>
      <Toaster position="top-right" />
      <div className={styles.shell}>
        <nav className={styles.topline} aria-label="Navegação">
          <button type="button" onClick={() => router.back()} className={styles.backButton}>
            <ArrowLeft size={15} /> Voltar
          </button>
          <span className={styles.brand}>SmartPlate</span>
        </nav>

        <header className={styles.hero}>
          <p className={styles.eyebrow}>Plano e assinatura</p>
          <h1>Um jeito mais leve<br /><span>de cuidar da rotina.</span></h1>
          <p className={styles.heroText}>Escolha o ritmo que combina com você. Seu acesso acompanha a sua jornada.</p>
        </header>

        <CurrentPlanBanner />
        <div className={styles.betaWrap}><BetaPlanSection /></div>

        <section className={styles.cards} aria-label="Planos de assinatura">
          {availablePlans.map((plan) => {
            const isSelected = selected === plan.interval;
            const isPopular = plan.isPopular;

            return (
              <article
                key={plan.interval}
                className={`${styles.card} ${isSelected ? styles.selected : ""} ${isPopular ? styles.popular : ""}`}
                onClick={() => setSelected(plan.interval)}
              >
                <div className={styles.planTop}>
                  <div>
                    <h2 className={styles.planTitle}>{plan.name.replace("Plano ", "")}</h2>
                    <p className={styles.planDescription}>{plan.description}</p>
                  </div>
                  {isPopular && <span className={styles.badge}>Escolha frequente</span>}
                </div>

                <div className={styles.priceBlock}>
                  <div>
                    <div className={styles.priceLine}>
                      <span className={styles.currency}>R$</span>
                      <span className={styles.price}>{plan.amount.toFixed(2).replace(".", ",")}</span>
                    </div>
                  </div>
                  <p className={styles.period}>cobrado por {plan.interval}</p>
                </div>

                <ul className={styles.featureList}>
                  {plan.features.map((feature) => (
                    <li key={feature} className={styles.feature}>
                      <Check size={15} className={styles.featureIcon} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  className={`${styles.action} ${isSelected ? styles.actionPrimary : ""}`}
                  onClick={() => handleSubscribe(plan.interval)}
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? "Aguarde..." : `Continuar com ${plan.interval}`}
                </button>
              </article>
            );
          })}
        </section>

        <div className={styles.trust}>
          <span><ShieldCheck size={14} /> Pagamento seguro</span>
          <span><Check size={14} /> Cancele quando quiser</span>
          <span>Sem taxas ocultas</span>
        </div>
      </div>
    </main>
  );
}
