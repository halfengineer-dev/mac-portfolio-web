import { ArrowRight, Banknote, CreditCard, ShieldCheck, Wallet, X } from "lucide-react";

/**
 * Payment Bottom Sheet matching Screenshot 3 and PaymentBottomSheet.tsx:
 * - Total Fare header with yellow login_tick.webp underline swoosh
 * - Jikeleza Wallet, Credit/Debit Card (InstaPay), and Cash radio cards
 * - Confirm & Continue CTA + security shield + payment_bottom.webp wave
 */
export default function PaymentBottomSheet({
  isVisible,
  currentFare,
  walletBalance,
  paymentMethod,
  onSelectPaymentMethod,
  onClose,
  onConfirm,
  onOpenWallet,
}) {
  if (!isVisible) return null;

  const normalized = (paymentMethod || "Cash").toLowerCase();
  const isWallet = normalized.includes("wallet");
  const isCard = normalized.includes("card");
  const isCash = !isWallet && !isCard;

  const hasInsufficientWallet = walletBalance < currentFare;
  const isRechargeState = isWallet && hasInsufficientWallet;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/55 flex flex-col justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-t-[26px] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Drag Handle */}
        <div className="w-full pt-2.5 pb-1 flex justify-center">
          <span className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0]" />
        </div>

        {/* Header */}
        <div className="px-5 pt-2 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[14px] bg-[#2F50C1]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#2F50C1]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">Total Fare</div>
              <div className="relative inline-block">
                <div className="text-[22px] font-extrabold text-[#111827] leading-tight">
                  R{Number(currentFare).toFixed(2)}
                </div>
                <img
                  src="/images/apps/jikeleza/login_tick.webp"
                  alt=""
                  className="w-[106px] h-[14px] object-contain -mt-1"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment selection"
            className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#1E293B] flex items-center justify-center hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pay Using Section */}
        <div className="px-5 pt-1 pb-2.5 flex items-start gap-2.5">
          <CreditCard className="w-5 h-5 text-[#2F50C1] mt-0.5 shrink-0" />
          <div>
            <div className="text-[14px] font-bold text-[#111827]">Pay Using</div>
            <div className="text-[11.5px] text-[#64748B]">
              Choose your preferred payment method
            </div>
          </div>
        </div>

        {/* Payment Methods Radio List */}
        <div className="px-5 space-y-2.5">
          {/* Jikeleza Wallet */}
          <PaymentRow
            selected={isWallet}
            onClick={() => onSelectPaymentMethod("Jikeleza Wallet")}
            iconBg="bg-blue-50"
            icon={<Wallet className="w-4 h-4 text-[#2F50C1]" />}
            title="Jikeleza Wallet"
            subtitle={
              hasInsufficientWallet
                ? `R${walletBalance.toFixed(2)} • Insufficient balance`
                : `R${walletBalance.toFixed(2)} Available`
            }
            subtitleDanger={hasInsufficientWallet}
          />

          {/* Credit/Debit Card */}
          <PaymentRow
            selected={isCard}
            onClick={() => onSelectPaymentMethod("Credit/Debit Card")}
            iconBg="bg-purple-50"
            icon={<CreditCard className="w-4 h-4 text-purple-600" />}
            title="Credit/Debit Card"
            subtitle="Pay securely via InstaPay"
          />

          {/* Cash */}
          <PaymentRow
            selected={isCash}
            onClick={() => onSelectPaymentMethod("Cash")}
            iconBg="bg-emerald-50"
            icon={<Banknote className="w-4 h-4 text-emerald-600" />}
            title="Cash"
            subtitle="Pay driver directly (Zero fee)"
          />
        </div>

        {/* Confirm Button */}
        <div className="px-5 pt-4">
          <button
            type="button"
            onClick={() => {
              if (isRechargeState) {
                onClose?.();
                onOpenWallet?.();
                return;
              }
              onConfirm?.();
            }}
            className={`w-full py-3.5 rounded-full text-white font-bold text-[14.5px] flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(47,80,193,0.32)] active:scale-[0.99] transition-all ${
              isRechargeState ? "bg-amber-600 hover:bg-amber-700" : "bg-[#2F50C1] hover:bg-[#243F99]"
            }`}
          >
            <span>{isRechargeState ? "Recharge Wallet" : "Confirm & Continue"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Trust Indicator */}
        <div className="px-5 pt-3 pb-1 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2F50C1]" />
          <span>Your payment is secure and protected</span>
        </div>

        {/* Bottom Wave Graphic */}
        <img
          src="/images/apps/jikeleza/payment_bottom.webp"
          alt=""
          className="w-full h-[54px] object-cover object-top pointer-events-none select-none mt-1"
        />
      </div>
    </div>
  );
}

function PaymentRow({
  selected,
  onClick,
  iconBg,
  icon,
  title,
  subtitle,
  subtitleDanger = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full p-3 rounded-[16px] border flex items-center gap-3 text-left transition-all ${
        selected
          ? "border-[1.8px] border-[#2F50C1] bg-[#2F50C1]/[0.03]"
          : "border-[#E2E8F0] bg-white hover:bg-slate-50"
      }`}
    >
      <span
        className={`w-9 h-9 rounded-[10px] ${iconBg} flex items-center justify-center shrink-0`}
      >
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[13.5px] font-bold text-[#111827]">{title}</div>
        <div
          className={`text-[11px] truncate ${
            subtitleDanger ? "text-[#EF4444] font-semibold" : "text-[#64748B]"
          }`}
        >
          {subtitle}
        </div>
      </div>
      <span
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
          selected ? "border-[#2F50C1]" : "border-[#CBD5E1]"
        }`}
      >
        {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#2F50C1]" />}
      </span>
    </button>
  );
}
