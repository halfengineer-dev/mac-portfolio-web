import { useState } from "react";
import {
  ArrowLeft,
  Banknote,
  Car,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Database,
  FileCheck2,
  FileText,
  HelpCircle,
  LogOut,
  MapPin,
  MonitorSmartphone,
  Moon,
  Pencil,
  ShieldCheck,
  Sun,
  SunMoon,
  TrendingUp,
  User,
  UserCog,
  UserPlus,
  UserX,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  CommissionWalletSubScreen,
  DocumentsSubScreen,
  DriverWalletPayoutsSubScreen,
  JikelezaCoinsSubScreen,
  RiderEarningsSubScreen,
  VehicleDetailsSubScreen,
} from "./DriverSubScreens";
import {
  EditProfileSubScreen,
  HelpCentreSubScreen,
  InviteFriendsSubScreen,
  LegalDocSubScreen,
  MarketerStatementModal,
  PaymentHistorySubScreen,
  PaymentMethodsSubScreen,
  SavedAddressesSubScreen,
} from "./ProfileSubScreens";

/**
 * Full Jikeleza Profile & Menu screen matching ProfileScreen.tsx, ProfileHeader.tsx,
 * ProfileOptionItem.tsx, and the attached screenshots.
 */
export default function ProfileMenuScreen({ store }) {
  const [subScreen, setSubScreen] = useState(null); // null | 'edit-profile' | 'addresses' | 'invite' | 'payment-methods' | 'payment-history' | 'help' | 'privacy' | 'terms'
  const [statementOpen, setStatementOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [logoutSheetOpen, setLogoutSheetOpen] = useState(false);
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);

  const isDark =
    store.themeMode === "dark" ||
    (store.themeMode === "system" &&
      typeof document !== "undefined" &&
      document.documentElement.getAttribute("data-theme") === "dark");

  const themeLabel =
    store.themeMode === "system"
      ? "System"
      : store.themeMode === "dark"
        ? "Dark"
        : "Light";

  if (subScreen === "edit-profile") {
    return (
      <EditProfileSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "addresses") {
    return (
      <SavedAddressesSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "invite") {
    return (
      <>
        <InviteFriendsSubScreen
          store={store}
          dark={isDark}
          onBack={() => setSubScreen(null)}
          onOpenStatement={() => setStatementOpen(true)}
        />
        <MarketerStatementModal
          isVisible={statementOpen}
          userProfile={store.userProfile}
          onClose={() => setStatementOpen(false)}
          onShare={() => {
            setStatementOpen(false);
            store.showNotice("Verification link copied: jikelezza.co.za/verify");
          }}
        />
      </>
    );
  }
  if (subScreen === "payment-methods") {
    return (
      <PaymentMethodsSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "payment-history") {
    return (
      <PaymentHistorySubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "help") {
    return (
      <HelpCentreSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "privacy") {
    return (
      <LegalDocSubScreen
        kind="privacy"
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "terms") {
    return (
      <LegalDocSubScreen
        kind="terms"
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }

  if (subScreen === "driver-vehicles") {
    return (
      <VehicleDetailsSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "driver-documents") {
    return (
      <DocumentsSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "driver-commission") {
    return (
      <CommissionWalletSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "driver-earnings") {
    return (
      <RiderEarningsSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "driver-wallet") {
    return (
      <DriverWalletPayoutsSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }
  if (subScreen === "driver-coins") {
    return (
      <JikelezaCoinsSubScreen
        store={store}
        dark={isDark}
        onBack={() => setSubScreen(null)}
      />
    );
  }

  const isDriver = store.role === "driver";
  const profile = isDriver ? store.driverProfile || {} : store.userProfile || {};
  const fullName =
    `${profile.firstName || ""} ${profile.lastName || ""}`.trim() ||
    (isDriver ? "GooglePlay Driver" : "Sourav Dubey");

  return (
    <div
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
        isDark ? "bg-[#12151B] text-[#F1F4FA]" : "bg-[#F8F9FB] text-[#111827]"
      }`}
    >
      <div className="flex-1 min-h-0 overflow-y-auto pb-8">
        {/* Top Back Button & Profile Header Card */}
        <div className="relative px-4 pt-3 pb-4">
          <button
            type="button"
            onClick={() => store.goBack()}
            aria-label="Back"
            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.1)] border ${
              isDark
                ? "bg-[#202733] border-[#2A3444] text-white"
                : "bg-white border-[#E2E8F0] text-[#111827]"
            }`}
          >
            <ArrowLeft className="w-[18px] h-[18px]" />
          </button>

          {/* Profile Card */}
          <div
            className={`relative mt-11 rounded-[20px] border pt-12 pb-5 px-4 text-center shadow-[0_4px_14px_rgba(0,0,0,0.06)] ${
              isDark
                ? "bg-[#202733] border-[#2A3444]"
                : "bg-white border-[#E2E8F0]"
            }`}
          >
            {/* Floating Avatar Ring */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2">
              <div
                className={`w-20 h-20 rounded-full border-[2.5px] border-[#2F50C1] p-0.5 flex items-center justify-center shadow-sm ${
                  isDark ? "bg-[#12151B]" : "bg-white"
                }`}
              >
                <div className="w-full h-full rounded-full bg-[#2F50C1]/12 flex items-center justify-center">
                  <User className="w-9 h-9 text-[#2F50C1]" />
                </div>
              </div>
            </div>

            <h2 className="text-[19px] font-bold tracking-tight">{fullName}</h2>
            <p className="text-[12.5px] text-[#64748B] mt-0.5">
              {profile.mobile || (isDriver ? "+27820000002" : "+27 820000001")}
            </p>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              {profile.email ||
                (isDriver ? "play-driver@jikeleza.taxi" : "sourav@jikeleza.taxi")}
            </p>

            <button
              type="button"
              onClick={() => setSubScreen("edit-profile")}
              className="mt-3.5 inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#2F50C1] hover:bg-[#243F99] text-white text-[13px] font-semibold shadow-sm transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        {/* Grouped Menu Sections */}
        <div className="px-4 space-y-4">
          {isDriver ? (
            <>
              {/* Driver Today's Earnings Mint Banner */}
              <button
                type="button"
                onClick={() => setSubScreen("driver-earnings")}
                className={`w-full rounded-[16px] border p-4 flex items-center justify-between gap-2 text-left transition-opacity hover:opacity-95 ${
                  isDark
                    ? "bg-[#1A2A22] border-[#1F3D2E]"
                    : "bg-[#ECFDF5] border-[#A7F3D0]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      isDark ? "bg-[#23372E] text-[#10B981]" : "bg-[#D1FAE5] text-[#10B981]"
                    }`}
                  >
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <div>
                    <div
                      className={`text-[13px] font-semibold ${
                        isDark ? "text-white" : "text-[#065F46]"
                      }`}
                    >
                      Today&apos;s Earnings
                    </div>
                    <div className="text-[17px] font-extrabold text-[#059669] leading-tight">
                      R{Number(store.driverEarningsToday || 0)}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#10B981] shrink-0">
                  <span>View Details</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>

              <Section title="Account" dark={isDark}>
                <OptionRow
                  icon={UserCog}
                  title="Edit Profile"
                  subtitle="Update name, email & photo"
                  onClick={() => setSubScreen("edit-profile")}
                  dark={isDark}
                />
                <OptionRow
                  icon={Users}
                  title="Invite Friends"
                  subtitle="Refer and earn rewards"
                  onClick={() => setSubScreen("invite")}
                  dark={isDark}
                />
                <OptionRow
                  icon={Car}
                  title="Vehicle Details"
                  subtitle="Manage your vehicle info"
                  onClick={() => setSubScreen("driver-vehicles")}
                  dark={isDark}
                />
                <OptionRow
                  icon={FileText}
                  title="Documents"
                  subtitle="License, RC & verification"
                  onClick={() => setSubScreen("driver-documents")}
                  dark={isDark}
                />
                <OptionRow
                  icon={UserX}
                  title="Delete Account"
                  subtitle="Permanently remove driver account & data"
                  destructive
                  onClick={() => setDeleteSheetOpen(true)}
                  dark={isDark}
                />
              </Section>

              <Section title="Commission Wallet" dark={isDark}>
                <OptionRow
                  icon={Wallet}
                  title="Recharge Wallet"
                  subtitle="Manage trip commission balance"
                  onClick={() => setSubScreen("driver-commission")}
                  dark={isDark}
                />
              </Section>

              <Section title="Earnings & Wallet" dark={isDark}>
                <OptionRow
                  icon={Banknote}
                  title="My Earnings"
                  subtitle="Track your daily earnings"
                  onClick={() => setSubScreen("driver-earnings")}
                  dark={isDark}
                />
                <OptionRow
                  icon={Wallet}
                  title="Wallet & Payouts"
                  subtitle="Bank account & withdrawals"
                  onClick={() => setSubScreen("driver-wallet")}
                  dark={isDark}
                />
                <OptionRow
                  icon={CircleDollarSign}
                  title="Jikeleza Coins"
                  subtitle="View balance & history"
                  onClick={() => setSubScreen("driver-coins")}
                  dark={isDark}
                />
              </Section>

              <Section title="Preferences" dark={isDark}>
                <OptionRow
                  icon={SunMoon}
                  title="Theme & Appearance"
                  subtitle={themeLabel}
                  rightLabel={themeLabel}
                  onClick={() => setThemeModalOpen(true)}
                  dark={isDark}
                />
              </Section>

              <Section title="Developer Tools" dark={isDark}>
                <OptionRow
                  icon={Database}
                  title="Clear App Storage"
                  subtitle="Clears all local data and resets state"
                  onClick={() => store.clearAppStorageDemo()}
                  dark={isDark}
                />
                <OptionRow
                  icon={Car}
                  title="Switch to Passenger Mode"
                  subtitle="Preview passenger & driver flows"
                  onClick={() => store.switchRole("passenger")}
                  dark={isDark}
                />
              </Section>

              <Section title="Support & Legal" dark={isDark}>
                <OptionRow
                  icon={HelpCircle}
                  title="Help Centre"
                  subtitle="FAQs & Support"
                  onClick={() => setSubScreen("help")}
                  dark={isDark}
                />
                <OptionRow
                  icon={ShieldCheck}
                  title="Privacy Policy"
                  onClick={() => setSubScreen("privacy")}
                  dark={isDark}
                />
              </Section>
            </>
          ) : (
            <>
              <Section title="Account" dark={isDark}>
                <OptionRow
                  icon={UserCog}
                  title="Edit Profile"
                  subtitle="Update name, email & photo"
                  onClick={() => setSubScreen("edit-profile")}
                  dark={isDark}
                />
                <OptionRow
                  icon={UserX}
                  title="Delete Account"
                  subtitle="Permanently remove account & data"
                  destructive
                  onClick={() => setDeleteSheetOpen(true)}
                  dark={isDark}
                />
              </Section>

              <Section title="Addresses" dark={isDark}>
                <OptionRow
                  icon={MapPin}
                  title="Saved Addresses"
                  subtitle="Home, Office, Gym & more"
                  onClick={() => setSubScreen("addresses")}
                  dark={isDark}
                />
              </Section>

              <Section title="Share & Safety" dark={isDark}>
                <OptionRow
                  icon={UserPlus}
                  title="Invite Friends"
                  subtitle="Earn on every ride"
                  onClick={() => setSubScreen("invite")}
                  dark={isDark}
                />
                <OptionRow
                  icon={FileCheck2}
                  title="Marketer Income Statement"
                  subtitle="Download verified referral earnings PDF"
                  onClick={() => setStatementOpen(true)}
                  dark={isDark}
                />
                <OptionRow
                  icon={ShieldCheck}
                  title="Safety"
                  subtitle="Trusted contacts & emergency"
                  onClick={() => store.navigate("safety")}
                  dark={isDark}
                />
              </Section>

              <Section title="Payments & Rewards" dark={isDark}>
                <OptionRow
                  icon={CreditCard}
                  title="Payment Methods"
                  subtitle="Manage saved cards & payment options"
                  onClick={() => setSubScreen("payment-methods")}
                  dark={isDark}
                />
                <OptionRow
                  icon={Wallet}
                  title="Wallet"
                  subtitle={`Balance: R${Number(store.walletBalance || 0).toFixed(2)}`}
                  onClick={() => store.navigate("wallet")}
                  dark={isDark}
                />
                <OptionRow
                  icon={CreditCard}
                  title="Payment History"
                  subtitle="View ride transactions"
                  onClick={() => setSubScreen("payment-history")}
                  dark={isDark}
                />
              </Section>

              <Section title="Preferences" dark={isDark}>
                <OptionRow
                  icon={SunMoon}
                  title="Theme & Appearance"
                  subtitle={themeLabel}
                  rightLabel={themeLabel}
                  onClick={() => setThemeModalOpen(true)}
                  dark={isDark}
                />
              </Section>

              <Section title="Developer Tools" dark={isDark}>
                <OptionRow
                  icon={Database}
                  title="Clear App Storage"
                  subtitle="Clears all local data and resets state"
                  onClick={() => store.clearAppStorageDemo()}
                  dark={isDark}
                />
                <OptionRow
                  icon={Car}
                  title="Switch to Driver Mode"
                  subtitle="Preview partner & passenger flows"
                  onClick={() => store.switchRole("driver")}
                  dark={isDark}
                />
              </Section>

              <Section title="Support & Legal" dark={isDark}>
                <OptionRow
                  icon={HelpCircle}
                  title="Help Centre"
                  subtitle="FAQs & Support"
                  onClick={() => setSubScreen("help")}
                  dark={isDark}
                />
                <OptionRow
                  icon={ShieldCheck}
                  title="Privacy Policy"
                  subtitle="Read our POPIA privacy policy"
                  onClick={() => setSubScreen("privacy")}
                  dark={isDark}
                />
                <OptionRow
                  icon={FileText}
                  title="Terms & Conditions"
                  subtitle="Platform and passenger terms"
                  onClick={() => setSubScreen("terms")}
                  dark={isDark}
                />
              </Section>
            </>
          )}

          {/* Logout Button */}
          <button
            type="button"
            onClick={() => setLogoutSheetOpen(true)}
            className={`w-full py-3.5 rounded-[16px] border font-bold text-[14.5px] flex items-center justify-center gap-2 transition-colors ${
              isDark
                ? "bg-red-500/12 border-red-500/30 text-red-400 hover:bg-red-500/20"
                : "bg-[#FEF2F2] border-[#FECACA] text-[#EF4444] hover:bg-red-100/70"
            }`}
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Logout</span>
          </button>

          {/* App Version */}
          <div className="text-center text-[11.5px] text-[#64748B] pb-2">
            {isDriver ? "Jikeleza Driver v1.0.0" : "Jikeleza v1.0.0"}
          </div>
        </div>
      </div>

      {/* Marketer Income Statement Modal */}
      <MarketerStatementModal
        isVisible={statementOpen}
        userProfile={store.userProfile}
        onClose={() => setStatementOpen(false)}
        onShare={() => {
          setStatementOpen(false);
          store.showNotice("Verification link copied: jikelezza.co.za/verify");
        }}
      />

      {/* 3-Mode Theme & Appearance Modal */}
      {themeModalOpen && (
        <div
          onClick={() => setThemeModalOpen(false)}
          className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-[20px] border p-4 space-y-3 shadow-2xl ${
              isDark ? "bg-[#202733] border-[#2A3444] text-white" : "bg-white border-[#E2E8F0] text-[#111827]"
            }`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[16px]">Choose Appearance</h4>
              <button type="button" onClick={() => setThemeModalOpen(false)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <div className="space-y-2">
              {[
                {
                  mode: "light",
                  label: "Light mode",
                  desc: "Crisp, high-contrast daytime theme (Default)",
                  Icon: Sun,
                },
                {
                  mode: "dark",
                  label: "Dark mode",
                  desc: "Calm slate & charcoal nighttime theme",
                  Icon: Moon,
                },
                {
                  mode: "system",
                  label: "Match system",
                  desc: "Matches your device display settings",
                  Icon: MonitorSmartphone,
                },
              ].map((opt) => {
                const selected = store.themeMode === opt.mode;
                const IconComp = opt.Icon;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => {
                      store.setThemeMode(opt.mode);
                      setThemeModalOpen(false);
                    }}
                    className={`w-full p-3 rounded-[14px] border flex items-center gap-3 text-left transition-all ${
                      selected
                        ? "border-[#2F50C1] bg-[#2F50C1]/10"
                        : isDark
                          ? "border-[#2A3444] bg-[#191E27]"
                          : "border-[#E2E8F0] bg-[#F8F9FB]"
                    }`}
                  >
                    <span className="w-9 h-9 rounded-[10px] bg-[#2F50C1]/12 text-[#2F50C1] flex items-center justify-center shrink-0">
                      <IconComp className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-bold">{opt.label}</div>
                      <div className="text-[11px] text-[#64748B]">{opt.desc}</div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? "border-[#2F50C1]" : "border-[#94A3B8]"
                      }`}
                    >
                      {selected && <span className="w-2 h-2 rounded-full bg-[#2F50C1]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Bottom Sheet */}
      {logoutSheetOpen && (
        <div
          onClick={() => setLogoutSheetOpen(false)}
          className="absolute inset-0 z-50 bg-black/50 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-t-[24px] p-5 space-y-4 shadow-2xl ${
              isDark ? "bg-[#202733] text-white" : "bg-white text-[#111827]"
            }`}
          >
            <div className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0] mx-auto" />
            <div>
              <h4 className="text-[18px] font-extrabold">Log Out?</h4>
              <p className="text-[13px] text-[#64748B] mt-1">
                You can sign back in anytime to continue exploring the Jikeleza preview.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLogoutSheetOpen(false)}
                className="py-3 rounded-xl bg-slate-100 text-[#111827] font-bold text-[13.5px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoutSheetOpen(false);
                  store.logoutDemo();
                }}
                className="py-3 rounded-xl bg-[#EF4444] text-white font-bold text-[13.5px]"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Bottom Sheet */}
      {deleteSheetOpen && (
        <div
          onClick={() => setDeleteSheetOpen(false)}
          className="absolute inset-0 z-50 bg-black/50 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-t-[24px] p-5 space-y-4 shadow-2xl ${
              isDark ? "bg-[#202733] text-white" : "bg-white text-[#111827]"
            }`}
          >
            <div className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0] mx-auto" />
            <div>
              <h4 className="text-[18px] font-extrabold text-[#EF4444]">Delete Account?</h4>
              <p className="text-[13px] text-[#64748B] mt-1">
                In demo mode, this resets your simulated account and returns to sign-in.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeleteSheetOpen(false)}
                className="py-3 rounded-xl bg-slate-100 text-[#111827] font-bold text-[13.5px]"
              >
                Keep Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteSheetOpen(false);
                  store.logoutDemo();
                }}
                className="py-3 rounded-xl bg-[#EF4444] text-white font-bold text-[13.5px]"
              >
                Delete Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, dark, children }) {
  return (
    <div className="space-y-2">
      <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[#64748B] ml-1">
        {title}
      </div>
      <div
        className={`rounded-[16px] border overflow-hidden divide-y ${
          dark
            ? "bg-[#202733] border-[#2A3444] divide-[#2A3444]"
            : "bg-white border-[#E2E8F0] divide-[#E2E8F0]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function OptionRow({
  icon: IconComp,
  title,
  subtitle,
  rightLabel,
  destructive = false,
  dark = false,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors ${
        dark ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"
      }`}
    >
      <span
        className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 ${
          destructive
            ? "bg-red-500/12 text-[#EF4444]"
            : "bg-[#2F50C1]/10 text-[#2F50C1]"
        }`}
      >
        <IconComp className="w-[18px] h-[18px]" />
      </span>

      <div className="flex-1 min-w-0">
        <div
          className={`text-[13.5px] font-semibold truncate ${
            destructive ? "text-[#EF4444]" : ""
          }`}
        >
          {title}
        </div>
        {subtitle && (
          <div className="text-[11px] text-[#64748B] truncate mt-0.5">{subtitle}</div>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0 text-[#64748B]">
        {rightLabel && <span className="text-[12px] font-medium">{rightLabel}</span>}
        <ChevronRight className="w-4 h-4" />
      </div>
    </button>
  );
}
