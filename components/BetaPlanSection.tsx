// components/BetaPlanSection.tsx
// Seção condicional de resgate/status do Código Beta na tela /subscribe
// (checklist Parte B). Nunca mostra formulário pra quem já usou um código
// (item 8) nem incentiva resgate pra quem já é Premium pago via Stripe
// (item 9 — a própria API /api/beta/redeem já bloqueia isso; aqui só evita
// mostrar a seção à toa).
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FlaskConical } from "lucide-react";
import { useBetaStatus } from "@/hooks/useBetaCode";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import styles from "@/app/subscribe/subscribe.module.css";

const BetaCodeRedeemModal = dynamic(() => import("./BetaCodeRedeemModal"), { ssr: false });

function formatExpiryDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function BetaPlanSection() {
  const { data: betaStatus } = useBetaStatus();
  const { data: subStatus } = useSubscriptionStatus();
  const [showModal, setShowModal] = useState(false);

  if (!betaStatus || !subStatus || subStatus.subscriptionActive) return null;

  if (!betaStatus.redeemed) {
    return (
      <>
        <div className={styles.currentPlan}>
          <span className={styles.currentIcon}><FlaskConical size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className={styles.currentTitle}>Acesso Beta</p>
            <p className={styles.currentDetail}>Recebeu um código? Ative seu acesso Premium.</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className={styles.action}
          >
            Inserir código Beta
          </button>
        </div>
        {showModal && <BetaCodeRedeemModal onClose={() => setShowModal(false)} />}
      </>
    );
  }

  return (
    <div className={styles.currentPlan}>
      <span className={styles.currentIcon}><FlaskConical size={18} /></span>
      <div className="min-w-0">
        <p className={styles.currentTitle}>{betaStatus.active ? "Acesso Beta" : "Período Beta encerrado"}</p>
        <p className={styles.currentDetail}>
          {betaStatus.active && betaStatus.expiresAt
            ? `Ativo até ${formatExpiryDate(betaStatus.expiresAt)}`
            : "Você pode escolher um plano para continuar com os recursos Premium."}
        </p>
      </div>
    </div>
  );
}
