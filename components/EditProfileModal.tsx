"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Scale, Target, ChefHat, Save, Upload, Loader, User as UserIcon, AtSign } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { useProfile } from "@/hooks/useProfile";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { DIET_TYPES, ALLERGY_OPTIONS, FOOD_SUGGESTION_OPTIONS, COOKING_LEVELS, DIET_GOALS, BUDGET_LEVELS, MAX_PREP_TIME_OPTIONS, ACTIVITY_LEVELS } from "@/lib/profile/options";
import type { PhysicalData, SocialProfileSummary, UserPreferences } from "@/types/profile";
import Avatar from "@/components/social/Avatar";
import styles from "@/app/profile/edit-profile-modal.module.css";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  physicalData: PhysicalData;
  preferences?: UserPreferences;
  socialProfile?: SocialProfileSummary;
  initialTab?: Tab;
}

type Tab = "identidade" | "dados" | "preferencias";

export default function EditProfileModal({ isOpen, onClose, physicalData, preferences, socialProfile, initialTab = "identidade" }: EditProfileModalProps) {
  const { user } = useUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { updatePhysicalData, updatePreferences, updateIdentity } = useProfile();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [displayName, setDisplayName] = useState(socialProfile?.displayName ?? "");
  const [username, setUsername] = useState(socialProfile?.username ?? "");
  const [bio, setBio] = useState(socialProfile?.bio ?? "");

  const [height, setHeight] = useState(String(physicalData?.height ?? ""));
  const [targetWeight, setTargetWeight] = useState(String(physicalData?.targetWeight ?? ""));
  const [dietGoal, setDietGoal] = useState(preferences?.dietGoal ?? "");
  const [birthDate, setBirthDate] = useState(physicalData?.birthDate ? physicalData.birthDate.slice(0, 10) : "");
  const [activityLevel, setActivityLevel] = useState(physicalData?.activityLevel ?? "");

  const [dietType, setDietType] = useState(physicalData?.dietType ?? "");
  const [allergies, setAllergies] = useState<string[]>(preferences?.allergies ?? []);
  const [preferredFoods, setPreferredFoods] = useState<string[]>(preferences?.preferredFoods ?? []);
  const [dislikedFoods, setDislikedFoods] = useState<string[]>(preferences?.dislikedFoods ?? []);
  const [cookingLevel, setCookingLevel] = useState(physicalData?.cookingLevel ?? "");
  const [maxPrepTime, setMaxPrepTime] = useState<number | null>(preferences?.maxPrepTime ?? null);
  const [budgetLevel, setBudgetLevel] = useState(preferences?.budgetLevel ?? "");
  const [additionalNotes, setAdditionalNotes] = useState(preferences?.additionalNotes ?? "");

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setDisplayName(socialProfile?.displayName ?? "");
    setUsername(socialProfile?.username ?? "");
    setBio(socialProfile?.bio ?? "");
    setHeight(String(physicalData?.height ?? ""));
    setTargetWeight(String(physicalData?.targetWeight ?? ""));
    setDietGoal(preferences?.dietGoal ?? "");
    setBirthDate(physicalData?.birthDate ? physicalData.birthDate.slice(0, 10) : "");
    setActivityLevel(physicalData?.activityLevel ?? "");
    setDietType(physicalData?.dietType ?? "");
    setAllergies(preferences?.allergies ?? []);
    setPreferredFoods(preferences?.preferredFoods ?? []);
    setDislikedFoods(preferences?.dislikedFoods ?? []);
    setCookingLevel(physicalData?.cookingLevel ?? "");
    setMaxPrepTime(preferences?.maxPrepTime ?? null);
    setBudgetLevel(preferences?.budgetLevel ?? "");
    setAdditionalNotes(preferences?.additionalNotes ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const debouncedUsername = useDebouncedValue(username.trim().toLowerCase(), 500);
  const [availability, setAvailability] = useState<{ available: boolean; reason: string | null } | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);

  useEffect(() => {
    if (!isOpen || debouncedUsername.length < 3) {
      setAvailability(null);
      return;
    }
    if (socialProfile?.username && debouncedUsername === socialProfile.username) {
      setAvailability({ available: true, reason: null });
      return;
    }
    let cancelled = false;
    setCheckingUsername(true);
    fetch(`/api/profile/username-availability?username=${encodeURIComponent(debouncedUsername)}`)
      .then((res) => res.json())
      .then((data) => !cancelled && setAvailability(data))
      .catch(() => !cancelled && setAvailability(null))
      .finally(() => !cancelled && setCheckingUsername(false));
    return () => {
      cancelled = true;
    };
  }, [debouncedUsername, socialProfile?.username, isOpen]);

  const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || uploadingImage) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Envie uma imagem JPEG, PNG ou WebP");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("A imagem deve ter no máximo 5MB");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setUploadingImage(true);
    try {
      // Usa a URL retornada diretamente pelo upload (nunca user.imageUrl após
      // um reload() — evita depender de timing de propagação do lado do
      // Clerk) e só considera concluído depois que o banco confirmar.
      const image = await user.setProfileImage({ file });
      if (!image.publicUrl) throw new Error("Upload sem URL retornada");
      await updateIdentity.mutateAsync({ customAvatarUrl: image.publicUrl });
      toast.success("Foto atualizada!");
    } catch (error) {
      console.error("Erro no upload:", error);
      toast.error("Erro ao atualizar foto");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    if (!user || uploadingImage) return;
    setUploadingImage(true);
    try {
      await user.setProfileImage({ file: null });
      await updateIdentity.mutateAsync({ customAvatarUrl: null });
      toast.success("Foto personalizada removida");
    } catch (error) {
      console.error("Erro ao remover foto:", error);
      toast.error("Erro ao remover foto");
    } finally {
      setUploadingImage(false);
    }
  };

  const toggleAllergy = (id: string) => setAllergies((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  const togglePreferred = (id: string) => setPreferredFoods((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  const toggleDisliked = (id: string) => setDislikedFoods((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));

  const isSaving = updatePhysicalData.isPending || updatePreferences.isPending || updateIdentity.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (username.trim().length >= 3 && availability?.available === false) {
      toast.error("Escolha um nome de usuário disponível antes de salvar");
      return;
    }

    try {
      const identityPatch: Record<string, unknown> = {};
      if (displayName.trim() && displayName.trim() !== socialProfile?.displayName) identityPatch.displayName = displayName.trim();
      if (username.trim() && username.trim().toLowerCase() !== socialProfile?.username) identityPatch.username = username.trim().toLowerCase();
      if (bio !== (socialProfile?.bio ?? "")) identityPatch.bio = bio.trim() || null;
      if (Object.keys(identityPatch).length > 0) {
        await updateIdentity.mutateAsync(identityPatch);
      }

      await updatePhysicalData.mutateAsync({
        height: height ? Number(height) : undefined,
        targetWeight: targetWeight ? Number(targetWeight) : undefined,
        dietType: dietType || undefined,
        cookingLevel: cookingLevel || undefined,
        birthDate: birthDate || undefined,
        activityLevel: activityLevel || undefined,
      });

      await updatePreferences.mutateAsync({
        allergies,
        preferredFoods,
        dislikedFoods,
        maxPrepTime,
        budgetLevel: (budgetLevel || undefined) as UserPreferences["budgetLevel"],
        dietGoal: (dietGoal || undefined) as UserPreferences["dietGoal"],
        additionalNotes: additionalNotes.trim() || null,
      });

      toast.success("Perfil atualizado com sucesso!");
      onClose();
    } catch {
      // erros já são exibidos via toast pelas próprias mutations
    }
  };

  const tabs: { id: Tab; label: string; icon: typeof UserIcon }[] = [
    { id: "identidade", label: "Identidade", icon: UserIcon },
    { id: "dados", label: "Dados", icon: Scale },
    { id: "preferencias", label: "Preferências", icon: ChefHat },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={styles.overlay}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className={styles.modal}
          >
            <div className={styles.header}>
              <div>
                <p className={styles.eyebrow}>Sua conta</p>
                <h2 className={styles.title}>Editar perfil</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Fechar edição de perfil" className={styles.closeButton}>
                <X size={19} />
              </button>
            </div>

            <div className={styles.tabs} role="tablist" aria-label="Seções do perfil">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  id={`profile-tab-${t.id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  aria-controls={`profile-panel-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`${styles.tab} ${tab === t.id ? styles.activeTab : ""}`}
                >
                  <t.icon size={15} /> {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {tab === "identidade" && (
                <div id="profile-panel-identidade" role="tabpanel" aria-labelledby="profile-tab-identidade" className={styles.panel}>
                  <div className={styles.avatarRow}>
                    <div className="relative">
                      <Avatar
                        avatarUrl={socialProfile?.avatarUrl}
                        name={user?.firstName || "U"}
                        sizeClassName={styles.avatar}
                        textSizeClassName="text-3xl"
                        fallbackClassName={styles.avatarFallback}
                      />
                      {uploadingImage && (
                        <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                          <Loader size={24} className="text-white animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingImage}
                          className={styles.uploadButton}
                        >
                          <Upload size={16} />
                          {uploadingImage ? "Enviando..." : "Trocar foto"}
                        </button>
                        {socialProfile?.hasCustomAvatar && (
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            disabled={uploadingImage}
                            title="Remover foto personalizada"
                            aria-label="Remover foto personalizada"
                            className={styles.removePhotoButton}
                          >
                            Remover
                          </button>
                        )}
                      </div>
                      <p className={styles.helper}>Formatos: JPG, PNG, WebP • Máx 5MB</p>
                    </div>
                  </div>

                  <div>
                    <label className={styles.label}>Nome</label>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value.slice(0, 40))}
                      className={styles.field}
                    />
                  </div>

                  <div>
                    <label className={styles.label}>Nome de usuário</label>
                    <div className="relative">
                      <AtSign size={14} className={styles.usernameIcon} />
                      <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 24))}
                        className={`${styles.field} ${styles.usernameField}`}
                      />
                    </div>
                    {username.length >= 3 && (
                      <p className={`${styles.availability} ${checkingUsername ? styles.availabilityPending : availability?.available ? styles.availabilityAvailable : styles.availabilityUnavailable}`}>
                        {checkingUsername ? "Verificando..." : availability?.available ? "Disponível" : availability ? "Indisponível" : ""}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={styles.label}>Bio</label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value.slice(0, 280))}
                      rows={2}
                      className={`${styles.field} ${styles.textarea}`}
                    />
                  </div>
                </div>
              )}

              {tab === "dados" && (
                <div id="profile-panel-dados" role="tabpanel" aria-labelledby="profile-tab-dados" className={styles.panel}>
                  <div className={styles.twoColumns}>
                    <div>
                      <label className={styles.label}>Altura (cm)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        placeholder="175"
                        className={styles.field}
                      />
                    </div>
                    <div>
                      <label className={styles.label}>Peso meta (kg)</label>
                      <input
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        value={targetWeight}
                        onChange={(e) => setTargetWeight(e.target.value)}
                        className={styles.field}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`${styles.label} ${styles.iconLabel}`}>
                      <Target size={12} /> Objetivo
                    </label>
                    <select
                      value={dietGoal}
                      onChange={(e) => setDietGoal(e.target.value)}
                      className={styles.field}
                    >
                      <option value="">Selecione</option>
                      {DIET_GOALS.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={styles.label}>Data de nascimento</label>
                    <input
                      type="date"
                      value={birthDate}
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className={styles.field}
                    />
                  </div>

                  <div>
                    <label className={styles.label}>Nível de atividade</label>
                    <select
                      value={activityLevel}
                      onChange={(e) => setActivityLevel(e.target.value)}
                      className={styles.field}
                    >
                      <option value="">Selecione</option>
                      {ACTIVITY_LEVELS.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                    <p className={styles.helper}>Usados só para calcular sua meta calórica — nunca são públicos.</p>
                  </div>

                  <p className={styles.helper}>
                    Para alterar seu peso atual, use o registro de peso na aba Perfil — assim seu histórico fica correto.
                  </p>
                </div>
              )}

              {tab === "preferencias" && (
                <div id="profile-panel-preferencias" role="tabpanel" aria-labelledby="profile-tab-preferencias" className={styles.panel}>
                  <div>
                    <label className={styles.label}>Tipo de dieta</label>
                    <select
                      value={dietType}
                      onChange={(e) => setDietType(e.target.value)}
                      className={styles.field}
                    >
                      <option value="">Selecione</option>
                      {DIET_TYPES.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className={styles.label}>Alergias / restrições</p>
                    <div className="flex flex-wrap gap-2">
                      {ALLERGY_OPTIONS.map((a) => (
                        <button
                          key={a.value}
                          type="button"
                          onClick={() => toggleAllergy(a.value)}
                          className={`${styles.chip} ${allergies.includes(a.value) ? styles.allergyChipSelected : ""}`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className={styles.label}>Gosto de</p>
                    <div className="flex flex-wrap gap-2">
                      {FOOD_SUGGESTION_OPTIONS.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => togglePreferred(f)}
                          className={`${styles.chip} ${preferredFoods.includes(f) ? styles.selectedChip : ""}`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className={styles.label}>Não gosto de</p>
                    <div className="flex flex-wrap gap-2">
                      {FOOD_SUGGESTION_OPTIONS.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => toggleDisliked(f)}
                          className={`${styles.chip} ${dislikedFoods.includes(f) ? styles.dislikedChipSelected : ""}`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={styles.label}>Nível na cozinha</label>
                    <select
                      value={cookingLevel}
                      onChange={(e) => setCookingLevel(e.target.value)}
                      className={styles.field}
                    >
                      <option value="">Selecione</option>
                      {COOKING_LEVELS.map((level) => (
                        <option key={level.value} value={level.value}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className={styles.label}>Tempo máximo de preparo</p>
                    <div className="flex flex-wrap gap-2">
                      {MAX_PREP_TIME_OPTIONS.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setMaxPrepTime(opt.value)}
                          className={`${styles.chip} ${maxPrepTime === opt.value ? styles.selectedChip : ""}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={styles.label}>Orçamento</label>
                    <div className="grid grid-cols-3 gap-2">
                      {BUDGET_LEVELS.map((b) => (
                        <button
                          key={b.value}
                          type="button"
                          onClick={() => setBudgetLevel(b.value)}
                          className={`${styles.budgetOption} ${budgetLevel === b.value ? styles.budgetOptionSelected : ""}`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={styles.label}>Observações</label>
                    <textarea
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value.slice(0, 500))}
                      rows={2}
                      className={`${styles.field} ${styles.textarea}`}
                    />
                  </div>
                </div>
              )}

              <div className={styles.actions}>
                <button type="button" onClick={onClose} className={styles.cancelButton}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className={styles.saveButton}
                >
                  {isSaving ? "Salvando..." : (
                    <>
                      <Save size={16} />
                      Salvar
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
