"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Bookmark, Check, CheckCheck, ChevronLeft, ChevronRight,
  Clock3, Coffee, Cookie, Heart, Loader2, Moon, MoreHorizontal,
  RefreshCw, Share2, ShoppingCart, Sparkles, Star, Sun, Trash2, X,
} from "lucide-react";

export interface WeeklyMobileMeal {
  name: string;
  description?: string;
  calories: number;
  prep_time?: number;
  difficulty?: string;
  rating?: number;
  emoji?: string;
  proteina?: number;
  carboidratos?: number;
  gordura?: number;
  ingredientes?: string[];
  modo_preparo?: string | string[];
  instructions?: string | string[];
  completed?: boolean;
  is_favorite?: boolean;
}

export interface WeeklyMobileDay {
  breakfast?: WeeklyMobileMeal | null;
  lunch?: WeeklyMobileMeal | null;
  dinner?: WeeklyMobileMeal | null;
  snacks?: WeeklyMobileMeal[];
}

export interface WeeklyMobilePlan {
  id: string;
  name?: string;
  dietType?: string;
  calories?: number;
  favorite?: boolean;
  createdAt: string;
}

interface WeeklyPlanMobileProps {
  weekDays: { short: string; english: string; date: number }[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
  selectedMeal: string;
  onSelectMeal: (meal: string) => void;
  savedPlans: WeeklyMobilePlan[];
  activePlan: WeeklyMobilePlan | null;
  dayPlan: WeeklyMobileDay;
  consumed: { totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number };
  onSelectPlan: (id: string) => void;
  onTogglePlanFavorite: (id: string, favorite: boolean) => void;
  onDeletePlan: (id: string) => void;
  onGenerate: () => void;
  onUpdateMeal: (type: string, patch: Record<string, unknown>, snackIndex?: number) => void;
  onSwap: (type: string, snackIndex?: number) => void;
  onShare: (meal: WeeklyMobileMeal) => void;
  isUpdating?: boolean;
  isDeleting?: boolean;
}

type Screen = "week" | "plans" | "actions" | "recipe" | "rating";
type MealSlot = "breakfast" | "lunch" | "dinner" | "snacks";

const BUTTON = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#e8f3f8] px-3 text-[13px] font-semibold text-[#26566c] transition-colors active:bg-[#d8eaf2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#26566c]";
const SURFACE = "rounded-[24px] bg-white";
const INK = "text-[#191a18]";
const MEAL_TYPES: { id: MealSlot; label: string; icon: typeof Sun }[] = [
  { id: "breakfast", label: "Café da manhã", icon: Coffee },
  { id: "lunch", label: "Almoço", icon: Sun },
  { id: "dinner", label: "Jantar", icon: Moon },
  { id: "snacks", label: "Lanches", icon: Cookie },
];
const getMacro = (meal: WeeklyMobileMeal, key: "proteina" | "carboidratos" | "gordura") => {
  const explicit = meal[key];
  if (typeof explicit === "number") return explicit;
  const fraction = key === "proteina" ? 0.3 / 4 : key === "carboidratos" ? 0.4 / 4 : 0.3 / 9;
  return Math.round((meal.calories || 0) * fraction);
};
const percent = (value: number, total: number) =>
  total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0;
const mondayOf = (date: Date) => {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
};
const datePlus = (date: Date, days: number) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};
const prettyWeek = (start: Date, end: Date) => {
  const beginMonth = start.toLocaleDateString("pt-BR", { month: "long" });
  const finalMonth = end.toLocaleDateString("pt-BR", { month: "long" });
  return start.getMonth() === end.getMonth()
    ? start.getDate() + " a " + end.getDate() + " de " + finalMonth
    : start.getDate() + " de " + beginMonth + " a " + end.getDate() + " de " + finalMonth;
};
const planLabel = (plan: WeeklyMobilePlan) => {
  if (plan.name && !/^Plano \d{1,2}\/\d{1,2}\/\d{4}$/.test(plan.name)) return plan.name;
  const diet = plan.dietType?.replace(/_/g, " ").trim();
  return diet ? "Plano " + diet.charAt(0).toLowerCase() + diet.slice(1) : plan.name || "Plano alimentar";
};

export default function WeeklyPlanMobile({
  selectedDay, onSelectDay, selectedMeal, onSelectMeal, savedPlans, activePlan,
  dayPlan, consumed, onSelectPlan, onTogglePlanFavorite, onDeletePlan,
  onGenerate, onUpdateMeal, onSwap, onShare, isUpdating, isDeleting,
}: WeeklyPlanMobileProps) {
  const [screen, setScreen] = useState<Screen>("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [snackIndex, setSnackIndex] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<WeeklyMobilePlan | null>(null);

  const start = datePlus(mondayOf(new Date()), weekOffset * 7);
  const end = datePlus(start, 6);
  const chosenDate = datePlus(start, selectedDay);
  const isCurrentWeek = weekOffset === 0;
  const shownPlan = isCurrentWeek ? activePlan : null;
  const day: WeeklyMobileDay = isCurrentWeek ? dayPlan : {};
  const meals: { meal: WeeklyMobileMeal; type: MealSlot; snackIndex?: number }[] = [
    ...(["breakfast", "lunch", "dinner"] as const)
      .filter((type) => !!day[type])
      .map((type) => ({ meal: day[type] as WeeklyMobileMeal, type })),
    ...((day.snacks || []).map((meal, index) => ({ meal, type: "snacks" as const, snackIndex: index }))),
  ];
  const chosenMeal = selectedMeal === "snacks"
    ? day.snacks?.[snackIndex] ?? day.snacks?.[0] ?? null
    : day[selectedMeal as "breakfast" | "lunch" | "dinner"] ?? null;
  const chosenSnack = selectedMeal === "snacks" ? Math.min(snackIndex, Math.max(0, (day.snacks?.length || 1) - 1)) : undefined;
  const selectedTab = MEAL_TYPES.find((item) => item.id === selectedMeal) || MEAL_TYPES[1];
  const SelectedIcon = selectedTab.icon;
  const totalCategories = (["breakfast", "lunch", "dinner"] as const).filter((t) => day[t]).length +
    (day.snacks?.length ? 1 : 0);
  const completedCategories = (["breakfast", "lunch", "dinner"] as const).filter((t) => day[t]?.completed).length +
    (day.snacks?.length && day.snacks.every((snack) => snack.completed) ? 1 : 0);
  const planned = {
    proteina: meals.reduce((sum, { meal }) => sum + getMacro(meal, "proteina"), 0),
    carboidratos: meals.reduce((sum, { meal }) => sum + getMacro(meal, "carboidratos"), 0),
    gordura: meals.reduce((sum, { meal }) => sum + getMacro(meal, "gordura"), 0),
  };
  const consumedForWeek = isCurrentWeek
    ? consumed
    : { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 };

  const close = () => setScreen("week");
  const patchSelected = (patch: Record<string, unknown>) => {
    if (!chosenMeal || !shownPlan) return;
    onUpdateMeal(selectedMeal, patch, chosenSnack);
  };
  const action = (key: "swap" | "favorite" | "rate" | "share") => {
    if (!chosenMeal) return;
    if (key === "swap") { close(); onSwap(selectedMeal, chosenSnack); }
    if (key === "favorite") { patchSelected({ is_favorite: !chosenMeal.is_favorite }); close(); }
    if (key === "rate") setScreen("rating");
    if (key === "share") { close(); onShare(chosenMeal); }
  };
  const goWeek = (offset: number) => {
    setWeekOffset(offset);
    if (offset === 0) onSelectDay((new Date().getDay() + 6) % 7);
    setScreen("week");
  };
  const Header = ({ title, description }: { title: string; description?: string }) => (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[26px] font-semibold leading-tight tracking-[-0.045em] text-[#191a18]">{title}</h2>
        {description && <p className="mt-1 text-[14px] leading-snug text-[#596568]">{description}</p>}
      </div>
      <button type="button" onClick={close} className={BUTTON + " h-11 w-11 shrink-0 !px-0"} aria-label="Voltar ao plano">
        <ArrowLeft size={19} />
      </button>
    </div>
  );

  return (
    <section aria-label="Plano semanal" className="min-h-full bg-[#f1f7fa] px-3 pb-5 pt-4 text-[#191a18]">
      <div className="mx-auto w-full max-w-[540px] space-y-3">
        {screen === "week" && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="whitespace-nowrap text-[clamp(25px,7.7vw,30px)] font-medium leading-[1.16] tracking-[-0.055em] text-[#191a18]">Plano semanal</h1>
                <p className="mt-[3px] whitespace-nowrap text-[14px] text-[#596568]">{prettyWeek(start, end)}</p>
              </div>
              <button type="button" onClick={() => setScreen("plans")} className={BUTTON + " shrink-0 !gap-[6px] !px-[10px]"} aria-label={"Meus planos, " + savedPlans.length + " salvos"}>
                <Bookmark size={16} strokeWidth={1.8} />
                <span>Meus planos ({savedPlans.length})</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-[18px]">
              <Link href="/shopping" className={BUTTON + " !gap-[7px] !px-[5px] !text-[13px]"}>
                <ShoppingCart size={18} strokeWidth={1.8} /> Lista de compras
              </Link>
              <button type="button" onClick={onGenerate} className={BUTTON + " !gap-[7px] !px-[5px] !text-[13px]"}>
                <Sparkles size={18} strokeWidth={1.8} /> Gerar novo plano
              </button>
            </div>

            <div className={SURFACE + " space-y-[9px] px-4 py-[10px]"}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-[15px] font-semibold">
                  {chosenDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase())}
                </h2>
                <div className="flex shrink-0 items-center gap-[2px]">
                  <button type="button" onClick={() => goWeek(weekOffset - 1)} aria-label="Semana anterior" className={BUTTON + " !h-11 !w-11 !px-0"}><ChevronLeft size={18} /></button>
                  <button type="button" onClick={() => goWeek(weekOffset + 1)} aria-label="Próxima semana" className={BUTTON + " !h-11 !w-11 !px-0"}><ChevronRight size={18} /></button>
                  <button type="button" onClick={() => goWeek(0)} className={BUTTON + " !h-11 !px-3"}>Hoje</button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-[2px]" aria-label="Dias da semana">
                {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((short, index) => (
                  <button type="button" key={short} onClick={() => onSelectDay(index)}
                    aria-label={datePlus(start, index).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
                    aria-pressed={selectedDay === index}
                    className={"flex h-[62px] min-w-0 flex-col items-center justify-center gap-[3px] rounded-[16px] transition-colors " + (selectedDay === index ? "bg-[#242723] text-white" : "bg-white text-[#191a18] hover:bg-[#f1f7fa]")}>
                    <span className={"text-[11px] font-semibold " + (selectedDay === index ? "text-[#e4f0f3]" : "text-[#596568]")}>{short}</span>
                    <span className="text-[19px] font-semibold leading-6">{datePlus(start, index).getDate()}</span>
                    <span className={"h-1 w-1 rounded-full " + (selectedDay === index ? "bg-[#f0a18a]" : "bg-transparent")} />
                  </button>
                ))}
              </div>
            </div>

            {shownPlan && (
              <div className={SURFACE + " flex min-h-[58px] items-center justify-between gap-2 px-3"}>
                <p className="min-w-0 flex-1 truncate text-[14px] font-medium text-[#596568]">{planLabel(shownPlan)}</p>
                <button type="button" aria-pressed={!!shownPlan.favorite}
                  onClick={() => onTogglePlanFavorite(shownPlan.id, !shownPlan.favorite)}
                  className={BUTTON + " shrink-0 !gap-[6px] !text-[13px]"}>
                  <Bookmark size={16} fill={shownPlan.favorite ? "#26566c" : "none"} />
                  {shownPlan.favorite ? "Plano salvo" : "Favoritar plano"}
                </button>
              </div>
            )}

            <div className="pt-[1px]">
              <div className="flex items-center justify-between">
                <h2 className="text-[22px] font-semibold leading-[1.2] tracking-[-0.035em]">
                  {chosenDate.toLocaleDateString("pt-BR", { weekday: "long" }).replace(/^./, (c) => c.toUpperCase())}, {chosenDate.getDate()}
                </h2>
                <div className="flex items-center gap-[4px]" aria-label={completedCategories + " de " + totalCategories + " refeições concluídas"}>
                  {Array.from({ length: Math.max(totalCategories, 4) }, (_, i) => (
                    <span key={i} className={"h-[4px] w-[17px] rounded-full " + (i < completedCategories ? "bg-[#92c3d3]" : "bg-[#cfdee3]")} />
                  ))}
                </div>
              </div>
              <p className="mt-[2px] text-[13px] text-[#596568]">{completedCategories} de {totalCategories || 4} refeições concluídas</p>
            </div>

            {!shownPlan ? (
              <div className={SURFACE + " space-y-3 p-5"}>
                <p className="text-[17px] font-semibold">{isCurrentWeek ? "Nenhum plano gerado" : "Nenhum plano para esta semana"}</p>
                <p className="text-[14px] text-[#596568]">{isCurrentWeek ? "Gere seu primeiro plano alimentar personalizado." : "Consulte outra semana ou gere um novo plano."}</p>
                <button type="button" onClick={onGenerate} className="h-11 w-full rounded-full bg-[#242723] text-[14px] font-semibold text-white">Gerar novo plano</button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-[10px]">
                  {MEAL_TYPES.map(({ id, label, icon: Icon }) => (
                    <button type="button" key={id} onClick={() => { onSelectMeal(id); setSnackIndex(0); }}
                      aria-pressed={selectedMeal === id}
                      className={"flex h-[46px] min-w-0 items-center gap-[8px] rounded-[14px] border px-[11px] text-left text-[13px] transition-colors " +
                        (selectedMeal === id ? "border-[#5d889c] bg-[#ddeef5] font-bold text-[#26566c]" : "border-[#e6edf0] bg-white font-medium text-[#191a18]")}>
                      <Icon size={17} strokeWidth={1.7} className="shrink-0 text-[#26566c]" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                {chosenMeal ? (
                  <div className={SURFACE + " space-y-[13px] p-4"}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[14px] font-medium text-[#596568]">
                        <span className="flex h-[38px] w-[38px] items-center justify-center rounded-[13px] bg-[#fcede7] text-[#bc6a50]"><SelectedIcon size={19} /></span>
                        {selectedTab.label}
                        {chosenMeal.is_favorite && <Heart size={14} className="fill-[#f0a18a] text-[#f0a18a]" aria-label="Favorita" />}
                      </div>
                      <button type="button" onClick={() => setScreen("actions")} className={BUTTON + " !h-[44px] !w-[44px] !px-0"} aria-label="Ações da refeição"><MoreHorizontal size={20} /></button>
                    </div>
                    {selectedMeal === "snacks" && (day.snacks?.length || 0) > 1 && (
                      <div className="flex flex-wrap gap-2">
                        {day.snacks?.map((snack, index) => (
                          <button key={index} type="button" onClick={() => setSnackIndex(index)} aria-pressed={snackIndex === index}
                            className={"rounded-full px-3 py-1.5 text-xs " + (snackIndex === index ? "bg-[#ddeef5] font-semibold text-[#26566c]" : "bg-[#f1f7fa] text-[#596568]")}>
                            Lanche {index + 1}
                          </button>
                        ))}
                      </div>
                    )}
                    <div>
                      <h3 className={"break-words text-[22px] font-semibold leading-[1.18] tracking-[-0.035em] " + INK}>{chosenMeal.name}</h3>
                      <div className="mt-[7px] flex items-center gap-[7px] text-[14px] text-[#596568]">
                        <span className="font-semibold text-[#191a18]">{Math.round(chosenMeal.calories || 0)} kcal</span>
                        <span>·</span>
                        <Clock3 size={15} strokeWidth={1.7} />
                        <span>{chosenMeal.prep_time || 0} min</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 border-t border-[#dce8ed] pt-[10px]">
                      {([
                        { label: "Proteína", key: "proteina", color: "#92c3d3" },
                        { label: "Carboidratos", key: "carboidratos", color: "#f0a18a" },
                        { label: "Gordura", key: "gordura", color: "#c6d6bf" },
                      ] as const).map(({ label, key, color }) => (
                        <div key={key} className="min-w-0">
                          <p className="text-[19px] font-semibold leading-tight">{getMacro(chosenMeal, key)} g</p>
                          <p className="mt-[2px] truncate text-[11px] text-[#596568]">{label}</p>
                          <div className="mt-[5px] h-[3px] w-[88%] rounded-full" style={{ backgroundColor: color }} />
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={() => setScreen("recipe")}
                      className="flex min-h-[31px] items-center gap-2 text-[14px] font-semibold text-[#26566c]">
                      Ver receita completa <ChevronRight size={18} />
                    </button>
                    <button type="button" onClick={() => patchSelected({ completed: !chosenMeal.completed })}
                      disabled={!!isUpdating}
                      className={"flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors disabled:opacity-60 " +
                        (chosenMeal.completed ? "bg-[#e1f2e9] text-[#266648]" : "bg-[#242723] text-white")}>
                      {isUpdating ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                      {chosenMeal.completed ? "Refeição concluída" : "Marcar como concluída"}
                    </button>
                  </div>
                ) : (
                  <div className={SURFACE + " p-5 text-[14px] text-[#596568]"}>Nenhuma refeição planejada nesta categoria.</div>
                )}

                <div className={SURFACE + " space-y-[9px] p-4"}>
                  <p className="text-[15px] font-semibold">Consumido no dia</p>
                  <p className="text-[23px] font-medium leading-none tracking-[-0.035em]">{consumedForWeek.totalCalories.toLocaleString("pt-BR")} <span className="text-[17px]">kcal</span></p>
                  <div className="grid grid-cols-3 gap-[8px]">
                    {([
                      { label: "Proteína", value: consumedForWeek.totalProtein, total: planned.proteina, color: "#92c3d3", track: "#e4f0f3" },
                      { label: "Carboidratos", value: consumedForWeek.totalCarbs, total: planned.carboidratos, color: "#f0a18a", track: "#fcede7" },
                      { label: "Gordura", value: consumedForWeek.totalFat, total: planned.gordura, color: "#c6d6bf", track: "#ebf2e7" },
                    ] as const).map(({ label, value, total, color, track }) => (
                      <div key={label} className="min-w-0 space-y-[5px]">
                        <div className="flex items-center gap-[4px] text-[11px] font-semibold text-[#37474c]">
                          <span className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ backgroundColor: color }} />
                          <span className="truncate">{label}</span>
                        </div>
                        <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.max(1, Math.round(total))}
                          className="h-[6px] overflow-hidden rounded-full" style={{ backgroundColor: track }}>
                          <div className="h-full rounded-full transition-all duration-300" style={{ backgroundColor: color, width: percent(value, total) + "%" }} />
                        </div>
                        <p className="text-[12px] font-semibold text-[#37474c]">{Math.round(value)} g</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {screen === "plans" && (
          <div className="space-y-4 px-1">
            <Header title="Meus planos" description="Selecione o plano que quer consultar." />
            {savedPlans.length ? savedPlans.map((plan) => (
              <div key={plan.id} className={SURFACE + " space-y-3 p-4"}>
                <div className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => { onSelectPlan(plan.id); goWeek(0); }}
                    className="min-w-0 flex-1 text-left">
                    <p className="truncate text-[17px] font-semibold">{planLabel(plan)}</p>
                    <p className="mt-1 text-[13px] text-[#596568]">{new Date(plan.createdAt).toLocaleDateString("pt-BR")}{plan.calories ? " · " + plan.calories + " kcal" : ""}</p>
                  </button>
                  <div className="flex items-center gap-[5px]">
                    <button type="button" onClick={() => onTogglePlanFavorite(plan.id, !plan.favorite)} className={BUTTON + " !w-11 !px-0"} aria-label={plan.favorite ? "Desfavoritar plano" : "Favoritar plano"}><Heart size={18} fill={plan.favorite ? "#26566c" : "none"} /></button>
                    <button type="button" onClick={() => setDeleteTarget(plan)} className={BUTTON + " !w-11 !px-0"} aria-label="Excluir plano"><Trash2 size={18} /></button>
                  </div>
                </div>
                {activePlan?.id === plan.id && <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e1f2e9] px-4 text-[14px] font-semibold text-[#266648]"><CheckCheck size={18} /> Plano atual</span>}
              </div>
            )) : <div className={SURFACE + " p-6 text-center"}><p className="font-semibold">Você ainda não tem planos salvos.</p><p className="mt-1 text-sm text-[#596568]">Gere um plano para começar.</p></div>}
            <button type="button" onClick={onGenerate} className="h-11 w-full rounded-full bg-[#242723] text-[14px] font-semibold text-white">Gerar novo plano</button>
          </div>
        )}

        {screen === "actions" && chosenMeal && (
          <div className="space-y-4 px-1">
            <Header title="Ações da refeição" description={chosenMeal.name} />
            <div className={SURFACE + " divide-y divide-[#dce8ed] px-4 py-2"}>
              {([
                { key: "swap", title: "Trocar refeição", icon: RefreshCw },
                { key: "favorite", title: chosenMeal.is_favorite ? "Remover dos favoritos" : "Favoritar refeição", icon: Heart },
                { key: "rate", title: "Avaliar refeição", icon: Star },
                { key: "share", title: "Compartilhar refeição", icon: Share2 },
              ] as const).map(({ key, title, icon: Icon }) => (
                <button type="button" key={key} onClick={() => action(key)} className="flex h-[70px] w-full items-center justify-between gap-2 text-left">
                  <span className="flex items-center gap-3 text-[16px] font-medium"><Icon size={18} className="text-[#26566c]" /> {title}</span>
                  <ChevronRight size={17} className="text-[#596568]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === "rating" && chosenMeal && (
          <div className="space-y-4 px-1">
            <Header title="Avaliar refeição" description={chosenMeal.name} />
            <div className={SURFACE + " space-y-3 p-4"}>
              <p className="text-[17px] font-semibold">O que você achou da refeição?</p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button type="button" key={star} onClick={() => { patchSelected({ rating: star }); close(); }}
                    aria-label={"Avaliar com " + star + " de 5 estrelas"}
                    className={BUTTON + " !h-11 !w-11 !px-0"}>
                    <Star size={20} fill={star <= (chosenMeal.rating || 0) ? "#f0a18a" : "none"} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {screen === "recipe" && chosenMeal && (
          <div className="space-y-4 px-1">
            <Header title="Receita completa" />
            <div className={SURFACE + " space-y-3 p-4"}>
              <p className="text-[13px] font-semibold text-[#26566c]">{selectedTab.label}</p>
              <h2 className="break-words text-[24px] font-semibold leading-tight tracking-[-0.03em]">{chosenMeal.name}</h2>
              <p className="text-[15px] text-[#596568]">{chosenMeal.calories} kcal · {chosenMeal.prep_time || 0} min</p>
              <hr className="border-[#dce8ed]" />
              <h3 className="text-[18px] font-semibold">Ingredientes</h3>
              {chosenMeal.ingredientes?.length ? (
                <ul className="space-y-3">
                  {chosenMeal.ingredientes.map((ingredient, index) => (
                    <li key={index} className="flex items-start gap-3 text-[16px]"><span className="mt-[10px] h-[5px] w-[5px] shrink-0 rounded-full bg-[#26566c]" />{ingredient}</li>
                  ))}
                </ul>
              ) : <p className="text-sm text-[#596568]">Ingredientes não informados neste plano.</p>}
              <hr className="border-[#dce8ed]" />
              <h3 className="text-[18px] font-semibold">Modo de preparo</h3>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#596568]">
                {Array.isArray(chosenMeal.modo_preparo) ? chosenMeal.modo_preparo.join("\n") :
                  typeof chosenMeal.modo_preparo === "string" ? chosenMeal.modo_preparo :
                  Array.isArray(chosenMeal.instructions) ? chosenMeal.instructions.join("\n") :
                  typeof chosenMeal.instructions === "string" ? chosenMeal.instructions :
                  chosenMeal.description || "Modo de preparo ainda não disponível para esta refeição."}
              </p>
              <button type="button" disabled={!!isUpdating} onClick={() => patchSelected({ completed: !chosenMeal.completed })}
                className={"flex h-11 w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold " + (chosenMeal.completed ? "bg-[#e1f2e9] text-[#266648]" : "bg-[#242723] text-white")}>
                <Check size={18} /> {chosenMeal.completed ? "Refeição concluída" : "Marcar como concluída"}
              </button>
            </div>
          </div>
        )}
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#f1f7fa] p-4" role="dialog" aria-modal="true" aria-label="Excluir plano">
          <div className="mx-auto w-full max-w-[540px] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[26px] font-semibold tracking-[-0.045em] text-[#191a18]">Excluir plano</h2>
              <button type="button" aria-label="Fechar" onClick={() => setDeleteTarget(null)} className={BUTTON + " !w-11 !px-0"}><X size={18} /></button>
            </div>
            <div className="space-y-3 rounded-[24px] bg-white p-4">
              <p className="text-[17px] font-semibold text-[#191a18]">{planLabel(deleteTarget)}</p>
              <p className="text-[15px] leading-snug text-[#596568]">O plano será removido dos seus planos salvos. Esta ação não pode ser desfeita.</p>
              <div className="grid grid-cols-2 gap-[9px]">
                <button type="button" onClick={() => setDeleteTarget(null)} className={BUTTON + " w-full"}>Cancelar</button>
                <button type="button" disabled={isDeleting} onClick={() => { onDeletePlan(deleteTarget.id); setDeleteTarget(null); }}
                  className="min-h-11 w-full rounded-full bg-[#af2929] text-[14px] font-semibold text-white disabled:opacity-60">{isDeleting ? "Excluindo..." : "Excluir plano"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
