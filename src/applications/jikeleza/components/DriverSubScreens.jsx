import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Download,
  FileBadge2,
  FileClock,
  FileText,
  HelpCircle,
  MoreVertical,
  Palette,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

function SubHeader({ title, subtitle, onBack, rightSlot, dark }) {
  return (
    <div className="px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 shrink-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className={`w-9 h-9 rounded-full flex items-center justify-center border shadow-sm shrink-0 ${
          dark
            ? "bg-[#202733] border-[#2A3444] text-white"
            : "bg-white border-slate-200 text-[#111827]"
        }`}
      >
        <ArrowLeft className="w-[18px] h-[18px]" />
      </button>

      <div className="flex-1 text-center min-w-0">
        <h2 className="text-[16px] font-bold tracking-tight truncate">{title}</h2>
        {subtitle && (
          <p className="text-[11px] text-[#64748B] truncate">{subtitle}</p>
        )}
      </div>

      <div className="min-w-9 flex justify-end">{rightSlot || <div className="w-9" />}</div>
    </div>
  );
}

/* ──────────────────────────── 1. Vehicle Details ──────────────────────────── */
export function VehicleDetailsSubScreen({ store, dark, onBack }) {
  const [menuVehicleId, setMenuVehicleId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [vehicleType, setVehicleType] = useState("car");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [plateNumber, setPlateNumber] = useState("");

  const vehicles = store.driverVehicles || [];
  const cardCls = dark
    ? "bg-[#202733] border-[#2A3444] text-white"
    : "bg-white border-slate-100 text-[#111827]";

  const handleAdd = (e) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim() || !plateNumber.trim()) {
      store.showNotice("Please enter brand, model, and plate number");
      return;
    }
    store.addDriverVehicle({
      vehicleType,
      brand: brand.trim(),
      model: model.trim(),
      color: color.trim() || "White",
      plateNumber: plateNumber.trim().toUpperCase(),
    });
    setBrand("");
    setModel("");
    setColor("");
    setPlateNumber("");
    setShowAddModal(false);
  };

  return (
    <div
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
        dark ? "bg-[#12151B] text-white" : "bg-[#FAFAFA] text-[#111827]"
      }`}
    >
      <SubHeader
        title="My Vehicles"
        subtitle="Manage your vehicles"
        onBack={onBack}
        dark={dark}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            aria-label="Add vehicle"
            className="w-9 h-9 rounded-full bg-[#2F50C1] text-white flex items-center justify-center shadow-sm"
          >
            <Plus className="w-[18px] h-[18px]" />
          </button>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6 space-y-3">
        {vehicles.map((v) => (
          <div
            key={v.id}
            className={`relative rounded-[18px] border p-4 shadow-[0_3px_12px_rgba(0,0,0,0.04)] ${cardCls}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-bold">
                <Car className="w-3 h-3" />
                {v.vehicleType.toUpperCase()}
              </span>
              {v.isActive && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[10px] font-extrabold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  ACTIVE DUTY
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <h3 className="text-[16px] font-extrabold truncate">
                  {v.brand} {v.model}
                </h3>
                <div className="flex items-center gap-1.5 text-[12px] text-[#64748B] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>{v.plateNumber}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[12px] text-[#64748B]">
                  <Palette className="w-3.5 h-3.5 text-slate-400" />
                  <span>{v.color}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <img
                  src={
                    v.vehicleType === "bike"
                      ? "/images/apps/jikeleza/bike.webp"
                      : "/images/apps/jikeleza/black_car.webp"
                  }
                  alt={v.model}
                  className="w-20 h-14 object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMenuVehicleId((curr) => (curr === v.id ? null : v.id))
                  }
                  className="p-1 rounded-full hover:bg-slate-100 text-slate-500"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {menuVehicleId === v.id && (
              <div
                className={`mt-3 pt-2.5 border-t flex items-center gap-2 ${
                  dark ? "border-[#2A3444]" : "border-slate-100"
                }`}
              >
                {!v.isActive && (
                  <button
                    type="button"
                    onClick={() => {
                      store.activateDriverVehicle(v.id);
                      setMenuVehicleId(null);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-[#2F50C1] text-white text-[11.5px] font-bold"
                  >
                    Set Active Duty
                  </button>
                )}
                {vehicles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      store.deleteDriverVehicle(v.id);
                      setMenuVehicleId(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-[11.5px] font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            )}

            <div className="mt-3 pt-2.5 border-t border-slate-100/80 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] text-[10.5px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </span>
              {v.isPrimary && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  Primary Vehicle
                </span>
              )}
            </div>
          </div>
        ))}

        {/* Add More Vehicles Card */}
        <div className={`rounded-[18px] border p-5 text-center ${cardCls}`}>
          <img
            src="/images/apps/jikeleza/clipboard_car.webp"
            alt="Add more vehicles"
            className="w-24 h-20 object-contain mx-auto mb-2.5"
          />
          <h4 className="text-[14.5px] font-bold">Add More Vehicles</h4>
          <p className="text-[11.5px] text-[#64748B] mt-1">
            You can add more vehicles and switch between them anytime.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2F50C1] text-white text-[12px] font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add New Vehicle
          </button>
        </div>

        {/* Security Banner */}
        <div className={`rounded-[14px] border p-3.5 flex items-center gap-3 ${cardCls}`}>
          <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12.5px] font-bold">Your data is secure</p>
            <p className="text-[11px] text-[#64748B]">
              We use industry-standard security to keep your vehicle info safe.
            </p>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <form
            onSubmit={handleAdd}
            className={`w-full rounded-t-[24px] p-4 space-y-3 border-t ${cardCls}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Add Vehicle</h3>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {["car", "bike"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setVehicleType(t)}
                  className={`py-2 rounded-xl text-[12px] font-bold border ${
                    vehicleType === t
                      ? "bg-[#2F50C1] text-white border-[#2F50C1]"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {t === "car" ? "Car / Hatchback" : "Motorcycle"}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Brand (e.g. Volkswagen)"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
            />
            <input
              type="text"
              placeholder="Model (e.g. Polo Vivo)"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Color (e.g. White)"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
              />
              <input
                type="text"
                placeholder="Plate (GP 77 JK ZN)"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900 uppercase"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F50C1] text-white text-[13px] font-bold"
            >
              Save Vehicle
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────── 2. Documents ──────────────────────────── */
export function DocumentsSubScreen({ store, dark, onBack }) {
  const [sortNewest, setSortNewest] = useState(true);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docNumber, setDocNumber] = useState("");

  const docs = store.driverDocuments || [];
  const sortedDocs = sortNewest ? docs : [...docs].reverse();
  const cardCls = dark
    ? "bg-[#202733] border-[#2A3444] text-white"
    : "bg-white border-slate-100 text-[#111827]";

  const iconStyle = (type) => {
    if (type === "license") return { bg: "bg-[#EFF6FF]", color: "text-[#3B82F6]" };
    if (type === "rc") return { bg: "bg-[#E0F2FE]", color: "text-[#0EA5E9]" };
    if (type === "aadhar") return { bg: "bg-[#F3E8FF]", color: "text-[#A855F7]" };
    if (type === "insurance") return { bg: "bg-[#FEF2F2]", color: "text-[#EF4444]" };
    return { bg: "bg-[#ECFDF5]", color: "text-[#10B981]" };
  };

  const handleUpload = (e) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    store.addDriverDocument({
      title: docTitle.trim(),
      type: "permit",
      docNumber: docNumber.trim() || "ZA-DOC-NEW",
      expiryDate: "31 Dec 2028",
    });
    setDocTitle("");
    setDocNumber("");
    setShowUploadModal(false);
  };

  return (
    <div
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
        dark ? "bg-[#12151B] text-white" : "bg-[#FAFAFA] text-[#111827]"
      }`}
    >
      <SubHeader
        title="Documents"
        subtitle="Manage your important documents"
        onBack={onBack}
        dark={dark}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            aria-label="Upload document"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-[#3730A3] flex items-center justify-center shadow-sm"
          >
            <FileClock className="w-4 h-4" />
          </button>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-bold">All Documents</h3>
          <button
            type="button"
            onClick={() => setSortNewest((v) => !v)}
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#3730A3]"
          >
            <span>Sort by: {sortNewest ? "Newest" : "Oldest"}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {sortedDocs.map((doc) => {
            const ic = iconStyle(doc.type);
            const verified = doc.status === "verified";
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setPreviewDoc(doc)}
                className={`w-full text-left rounded-[16px] border p-3.5 flex items-center justify-between gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.03)] ${cardCls}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${ic.bg} ${ic.color}`}
                  >
                    <FileBadge2 className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold truncate">{doc.title}</p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {doc.expiryDate
                        ? `Expires on ${doc.expiryDate}`
                        : `Added on ${doc.uploadDate}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                      verified
                        ? "bg-[#ECFDF5] text-[#10B981]"
                        : "bg-[#FFFBEB] text-[#D97706]"
                    }`}
                  >
                    {verified ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {verified ? "Verified" : "Pending"}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowUploadModal(true)}
          className="w-full py-2.5 rounded-xl border border-dashed border-[#2F50C1] text-[#2F50C1] text-[12px] font-bold hover:bg-[#EEF2FF]/60"
        >
          + Upload Additional Permit / Document
        </button>

        {/* Security Footer */}
        <div
          className={`rounded-[18px] border p-4 flex items-center justify-between gap-3 ${cardCls}`}
        >
          <div className="flex items-start gap-2.5 flex-1">
            <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#3730A3] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[12.5px] font-bold">Keep your documents safe</p>
              <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                We use bank-level security to keep your documents protected.
              </p>
            </div>
          </div>
          <img
            src="/images/apps/jikeleza/document_security.webp"
            alt="Document security"
            className="w-16 h-16 object-contain shrink-0"
          />
        </div>
      </div>

      {previewDoc && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <div className={`w-full rounded-t-[24px] p-4 space-y-3 border-t ${cardCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">{previewDoc.title}</h3>
              <button type="button" onClick={() => setPreviewDoc(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[12px] space-y-1.5 text-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Document No.</span>
                <span className="font-bold">{previewDoc.docNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Uploaded</span>
                <span className="font-semibold">{previewDoc.uploadDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Expiry Date</span>
                <span className="font-semibold">{previewDoc.expiryDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Verification</span>
                <span className="font-bold capitalize text-emerald-600">
                  {previewDoc.status}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              className="w-full py-2.5 rounded-xl bg-[#2F50C1] text-white text-[12.5px] font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <form
            onSubmit={handleUpload}
            className={`w-full rounded-t-[24px] p-4 space-y-3 border-t ${cardCls}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Upload Document</h3>
              <button type="button" onClick={() => setShowUploadModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Document Title (e.g. Operating Permit)"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
            />
            <input
              type="text"
              placeholder="Reference / Document Number"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F50C1] text-white text-[12.5px] font-bold"
            >
              Submit for Verification
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────── 3. Commission Wallet (Recharge Wallet) ──────────────────────────── */
export function CommissionWalletSubScreen({ store, dark, onBack }) {
  const [topUpOpen, setTopUpOpen] = useState(false);
  const cw = store.driverCommissionWallet;
  const pct =
    cw.totalRecharged > 0
      ? Math.min(100, Math.round((cw.balance / cw.totalRecharged) * 100))
      : 0;

  const cardCls = dark
    ? "bg-[#202733] border-[#2A3444] text-white"
    : "bg-white border-slate-100 text-[#111827]";

  return (
    <div
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
        dark ? "bg-[#12151B] text-white" : "bg-[#FAF8FF] text-[#111827]"
      }`}
    >
      <SubHeader
        title="Commission Wallet"
        onBack={onBack}
        dark={dark}
        rightSlot={
          <button
            type="button"
            onClick={() =>
              store.showNotice(
                "Holds credit used to settle 8% platform trip commissions. Unused balance never expires."
              )
            }
            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-500 flex items-center justify-center shadow-sm"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-20 space-y-4">
        {/* Main Recharge Wallet Card */}
        <div
          className="rounded-[22px] p-4 border border-[#DCE4FF] shadow-sm"
          style={{
            background: "linear-gradient(145deg, #EDF2FF 0%, #F5F7FF 100%)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10.5px] font-extrabold tracking-wider text-[#2F50C1]">
              RECHARGE WALLET
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-extrabold">
              ACTIVE
            </span>
          </div>

          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-xl bg-[#2F50C1] text-white flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#0F172A]">
                Trip Commission Balance
              </p>
              <p className="text-[11px] text-[#059669] font-semibold inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                Pay-per-trip credit (8%)
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex-1">
              <p className="text-[11px] text-[#64748B]">Available Balance</p>
              <p className="text-[26px] font-extrabold text-[#0F172A] leading-tight">
                R{cw.balance.toFixed(0)}
              </p>
              <p className="text-[11px] text-[#64748B]">of R{cw.totalRecharged}</p>
              <div className="mt-2 h-2 w-full bg-white rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2F50C1] rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#475569] mt-1">
                <strong className="text-[#2F50C1]">{pct}%</strong> remaining
              </p>
            </div>
            <img
              src="/images/apps/jikeleza/wallet_3d.webp"
              alt="Commission Wallet"
              className="w-20 h-20 object-contain shrink-0"
            />
          </div>
        </div>

        {/* Balance Summary */}
        <div className={`rounded-[18px] border p-4 space-y-3 ${cardCls}`}>
          <h3 className="text-[14px] font-bold">Balance Summary</h3>
          <div className="space-y-2.5 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Total Recharged</span>
              <span className="font-bold text-[#2F50C1]">R{cw.totalRecharged}</span>
            </div>
            <div className="h-px bg-slate-100" />
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Amount Used</span>
              <span className="font-bold">R{cw.amountUsed}</span>
            </div>
            <div className="h-px bg-slate-100" />
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Remaining Balance</span>
              <span className="font-bold text-[#2F50C1]">R{cw.balance}</span>
            </div>
            <div className="h-px bg-slate-100" />
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Last Recharge</span>
              <span className="font-semibold">{cw.lastRechargeDate}</span>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div>
          <h3 className="text-[14px] font-bold mb-2">Recent Transactions</h3>
          <div className={`rounded-[18px] border divide-y divide-slate-100 ${cardCls}`}>
            {cw.transactions.map((tx) => {
              const isCredit = tx.amount > 0;
              return (
                <div key={tx.id} className="p-3.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit ? "bg-[#E6F0FF] text-[#2563EB]" : "bg-[#FFEBEE] text-[#D32F2F]"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold truncate">{tx.description}</p>
                      <p className="text-[10.5px] text-[#64748B]">{tx.createdAt}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[13px] font-bold shrink-0 ${
                      isCredit ? "text-[#008A49]" : ""
                    }`}
                  >
                    {isCredit ? "+" : "-"} R{Math.abs(tx.amount).toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Top Up CTA */}
      <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-white via-white to-transparent">
        <button
          type="button"
          onClick={() => setTopUpOpen(true)}
          className="w-full py-3 rounded-2xl bg-[#2F50C1] hover:bg-[#243F99] text-white font-bold text-[13.5px] shadow-md flex items-center justify-center gap-2"
        >
          <Wallet className="w-4 h-4" />
          <span>Top Up Balance</span>
        </button>
      </div>

      {topUpOpen && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <div className={`w-full rounded-t-[24px] p-4 space-y-3 border-t ${cardCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Select Top-Up Pack</h3>
              <button type="button" onClick={() => setTopUpOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[20, 50, 100, 200].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    store.topUpCommissionWallet(amt);
                    setTopUpOpen(false);
                  }}
                  className="p-3 rounded-xl border border-[#2F50C1]/30 bg-[#EEF2FF] text-left hover:bg-[#E0E7FF]"
                >
                  <p className="text-[15px] font-extrabold text-[#2F50C1]">R{amt}</p>
                  <p className="text-[10.5px] text-[#475569]">
                    Instant Commission Credit
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────── 4. My Earnings ──────────────────────────── */
const GRAPH_DATA = {
  today: [
    { label: "8am", val: 0 },
    { label: "10am", val: 0 },
    { label: "12pm", val: 0 },
    { label: "2pm", val: 0 },
    { label: "4pm", val: 0 },
  ],
  week: [
    { label: "Mon", val: 210 },
    { label: "Tue", val: 340 },
    { label: "Wed", val: 280 },
    { label: "Thu", val: 410 },
    { label: "Fri", val: 520 },
  ],
  month: [
    { label: "W1", val: 1120 },
    { label: "W2", val: 1480 },
    { label: "W3", val: 1290 },
    { label: "W4", val: 1640 },
  ],
};

export function RiderEarningsSubScreen({ store, dark, onBack }) {
  const [period, setPeriod] = useState("week");
  const [statementOpen, setStatementOpen] = useState(false);

  const liveToday = store.driverEarningsToday || 0;
  const statsByPeriod = {
    today: {
      total: liveToday,
      trips: store.driverTripsToday || 0,
      time: `${Number(store.driverOnlineHoursToday || 0).toFixed(1)}h`,
      rating: "4.9",
      gross: liveToday,
      commission: Number((liveToday * 0.08).toFixed(2)),
    },
    week: {
      total: 1760 + liveToday,
      trips: 38 + (store.driverTripsToday || 0),
      time: "24.5h",
      rating: "4.9",
      gross: 1913 + liveToday,
      commission: Number((153 + liveToday * 0.08).toFixed(2)),
    },
    month: {
      total: 5530 + liveToday,
      trips: 124 + (store.driverTripsToday || 0),
      time: "88.0h",
      rating: "4.9",
      gross: 6010 + liveToday,
      commission: Number((480 + liveToday * 0.08).toFixed(2)),
    },
  };

  const current = statsByPeriod[period];
  const bars = GRAPH_DATA[period];
  const maxBar = Math.max(...bars.map((b) => b.val), 100);
  const cardCls = dark
    ? "bg-[#202733] border-[#2A3444] text-white"
    : "bg-white border-slate-100 text-[#111827]";

  return (
    <div
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
        dark ? "bg-[#12151B] text-white" : "bg-[#FAFAFA] text-[#111827]"
      }`}
    >
      <SubHeader
        title="Earnings"
        onBack={onBack}
        dark={dark}
        rightSlot={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatementOpen(true)}
              aria-label="Download statement"
              className="w-8 h-8 rounded-full bg-white border border-slate-200 text-[#6366F1] flex items-center justify-center"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setPeriod((p) => (p === "today" ? "week" : p === "week" ? "month" : "today"))
              }
              aria-label="Cycle period"
              className="w-8 h-8 rounded-full bg-white border border-slate-200 text-[#6366F1] flex items-center justify-center"
            >
              <Calendar className="w-4 h-4" />
            </button>
          </div>
        }
      />

      {/* Period Filter Tabs */}
      <div className="px-4 pb-2 flex gap-2 shrink-0">
        {[
          { id: "today", label: "Today" },
          { id: "week", label: "This Week" },
          { id: "month", label: "This Month" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={`flex-1 py-1.5 rounded-full text-[12px] font-bold border transition-colors ${
              period === tab.id
                ? "bg-[#2F50C1] text-white border-[#2F50C1]"
                : "bg-white text-[#64748B] border-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6 space-y-3.5">
        {/* Total Earnings Gradient Card */}
        <div
          className="rounded-[20px] p-4.5 text-white shadow-md"
          style={{
            background: "linear-gradient(135deg, #2F4BC5 0%, #4F7BFF 100%)",
          }}
        >
          <p className="text-[11.5px] text-white/85 font-medium">
            {period === "today"
              ? "Today"
              : period === "week"
                ? "This Week"
                : "This Month"}{" "}
            Net Earnings
          </p>
          <p className="text-[28px] font-extrabold mt-1">
            R{current.total.toLocaleString("en-ZA")}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
            <TrendingUp className="w-3 h-3" />
            +12% vs previous period
          </span>
        </div>

        {/* Official Income Statement Banner */}
        <button
          type="button"
          onClick={() => setStatementOpen(true)}
          className={`w-full text-left rounded-[14px] border p-3.5 flex items-center justify-between gap-3 ${cardCls}`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#0B2265] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-bold">Official Income Statement</p>
              <p className="text-[11px] text-[#64748B]">
                Download verified PDF for banks & finance
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#6366F1]" />
        </button>

        {/* Bar Chart Card */}
        <div className={`rounded-[18px] border p-4 ${cardCls}`}>
          <p className="text-[13.5px] font-bold mb-3">Earnings Trend</p>
          <div className="h-28 flex items-end justify-between gap-2 pt-3">
            {bars.map((b) => {
              const heightPct = b.val > 0 ? Math.max(14, (b.val / maxBar) * 100) : 6;
              return (
                <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full h-20 flex items-end justify-center">
                    <div
                      className="w-6 rounded-t-lg bg-[#2F50C1]/85 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#64748B]">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Trips", value: current.trips },
            { label: "Online", value: current.time },
            { label: "Rating", value: `${current.rating}★` },
          ].map((s) => (
            <div key={s.label} className={`rounded-[14px] border p-3 text-center ${cardCls}`}>
              <p className="text-[16px] font-extrabold">{s.value}</p>
              <p className="text-[10.5px] text-[#64748B] font-medium mt-0.5">
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* Breakdown Card */}
        <div className={`rounded-[18px] border p-4 space-y-2.5 text-[12.5px] ${cardCls}`}>
          <h4 className="text-[13.5px] font-bold">Earnings Breakdown</h4>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Gross Trip Fares</span>
            <span className="font-bold">R{current.gross}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Platform Commission (8%)</span>
            <span className="font-semibold text-red-500">-R{current.commission}</span>
          </div>
          <div className="h-px bg-slate-100" />
          <div className="flex justify-between">
            <span className="font-bold">Net Driver Earnings</span>
            <span className="font-extrabold text-[#10B981]">R{current.total}</span>
          </div>
        </div>
      </div>

      {statementOpen && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <div className={`w-full rounded-t-[24px] p-4 space-y-3 border-t ${cardCls}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] font-bold">Official Income Statement</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                  Verified
                </span>
              </div>
              <button type="button" onClick={() => setStatementOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <p className="text-[12px] text-[#64748B]">
              Driver: <strong>GooglePlay Driver</strong> · Verify at{" "}
              <span className="text-[#2F50C1]">jikelezza.co.za/verify</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setStatementOpen(false);
                store.showNotice("Income statement PDF link copied to clipboard");
              }}
              className="w-full py-2.5 rounded-xl bg-[#2F50C1] text-white text-[12.5px] font-bold"
            >
              Download Verified Statement PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────── 5. Wallet & Payouts ──────────────────────────── */
export function DriverWalletPayoutsSubScreen({ store, dark, onBack }) {
  const [bankOpen, setBankOpen] = useState(false);
  const pw = store.driverPayoutWallet;
  const [bankName, setBankName] = useState(pw.bankAccount?.bankName || "");
  const [accountNumber, setAccountNumber] = useState(
    pw.bankAccount?.accountNumber || ""
  );

  const cardCls = dark
    ? "bg-[#202733] border-[#2A3444] text-white"
    : "bg-white border-slate-100 text-[#111827]";

  return (
    <div
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
        dark ? "bg-[#12151B] text-white" : "bg-[#FAFAFA] text-[#111827]"
      }`}
    >
      <SubHeader
        title="Payout Wallet"
        subtitle="Manage your earnings"
        onBack={onBack}
        dark={dark}
      />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6 space-y-3.5">
        {/* Balance Card */}
        <div
          className="rounded-[22px] p-4.5 text-white shadow-md"
          style={{
            background: "linear-gradient(135deg, #1E3A8A 0%, #2F50C1 100%)",
          }}
        >
          <p className="text-[11.5px] text-white/80">Available for Payout</p>
          <p className="text-[28px] font-extrabold mt-0.5">
            R{pw.balance.toLocaleString("en-ZA")}
          </p>

          <div className="mt-3 pt-3 border-t border-white/15 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <p className="text-white/75">Pending Settlement</p>
              <p className="font-bold">R{pw.pendingAmount}</p>
            </div>
            <div>
              <p className="text-white/75">Lifetime Earnings</p>
              <p className="font-bold">R{pw.lifetimeEarnings.toLocaleString("en-ZA")}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => store.withdrawDriverPayout(Math.min(500, pw.balance))}
            disabled={pw.balance <= 0}
            className="mt-3.5 w-full py-2.5 rounded-xl bg-white text-[#2F50C1] font-extrabold text-[12.5px] disabled:opacity-50"
          >
            Withdraw to {pw.bankAccount?.bankName || "Bank"}
          </button>
        </div>

        {/* Linked Bank Account */}
        <div className={`rounded-[18px] border p-4 flex items-center justify-between gap-3 ${cardCls}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#2F50C1] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold truncate">
                {pw.bankAccount?.bankName || "Add Bank Account"}
              </p>
              <p className="text-[11px] text-[#64748B]">
                •••• {pw.bankAccount?.accountNumber?.slice(-4) || "0000"} · Verified
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBankOpen(true)}
            className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#2F50C1] text-[11px] font-bold shrink-0"
          >
            Edit
          </button>
        </div>

        {/* Payout Schedule Info */}
        <div className={`rounded-[16px] border p-3.5 flex items-center gap-3 ${cardCls}`}>
          <Calendar className="w-5 h-5 text-[#10B981] shrink-0" />
          <div className="text-[11.5px]">
            <p className="font-bold">Next Scheduled Payout: {pw.nextPayoutDate}</p>
            <p className="text-[#64748B]">Automatic weekly EFT settlement</p>
          </div>
        </div>

        {/* Payout History */}
        <div>
          <h3 className="text-[14px] font-bold mb-2">Recent Payout Activity</h3>
          <div className={`rounded-[18px] border divide-y divide-slate-100 ${cardCls}`}>
            {pw.transactions.map((t) => (
              <div key={t.id} className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold truncate">{t.title}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {t.date} · {t.status}
                  </p>
                </div>
                <span className="text-[13px] font-extrabold text-[#10B981] shrink-0">
                  R{t.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {bankOpen && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bankName.trim() || !accountNumber.trim()) return;
              store.saveDriverBankAccount({
                ...pw.bankAccount,
                bankName: bankName.trim(),
                accountNumber: accountNumber.trim(),
              });
              setBankOpen(false);
            }}
            className={`w-full rounded-t-[24px] p-4 space-y-3 border-t ${cardCls}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Update Payout Bank</h3>
              <button type="button" onClick={() => setBankOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Bank Name"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
            />
            <input
              type="text"
              placeholder="Account Number"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F50C1] text-white text-[12.5px] font-bold"
            >
              Save Bank Details
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────── 6. Jikeleza Coins ──────────────────────────── */
export function JikelezaCoinsSubScreen({ store, dark, onBack }) {
  const coins = store.driverCoins;
  const cardCls = dark
    ? "bg-[#202733] border-[#2A3444] text-white"
    : "bg-white border-slate-100 text-[#111827]";

  const vouchers = [
    { id: "v1", title: "Engen Fuel R50 Off", cost: 100 },
    { id: "v2", title: "Full Car Wash Pass", cost: 75 },
    { id: "v3", title: "Vodacom Airtime R25", cost: 50 },
  ];

  return (
    <div
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
        dark ? "bg-[#12151B] text-white" : "bg-[#FAFAFA] text-[#111827]"
      }`}
    >
      <SubHeader title="Jikeleza Coins" onBack={onBack} dark={dark} />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6 space-y-4">
        {/* Coins Balance Card */}
        <div
          className={`rounded-[22px] border p-5 text-center ${
            dark
              ? "bg-[#1E1B16] border-[#3D3016]"
              : "bg-[#FFFBEB] border-[#FDE68A]"
          }`}
        >
          <div className="w-16 h-16 rounded-full bg-[#FEF3C7] text-[#F59E0B] mx-auto flex items-center justify-center mb-2">
            <Coins className="w-8 h-8" />
          </div>
          <p className="text-[12px] font-semibold text-[#92400E]">Your Balance</p>
          <p className="text-[32px] font-extrabold text-[#D97706] leading-tight">
            {coins.balance}
          </p>
          <p className="text-[11.5px] font-bold text-[#B45309]">Coins</p>

          <div className="mt-3.5 py-2 px-3 rounded-xl bg-[#FEF3C7] inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#92400E]">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Use Jikeleza Coins To Buy Vouchers</span>
          </div>
        </div>

        {/* Partner Vouchers */}
        <div>
          <h3 className="text-[14px] font-bold mb-2">Redeem Rewards</h3>
          <div className="space-y-2">
            {vouchers.map((v) => (
              <div
                key={v.id}
                className={`rounded-[14px] border p-3 flex items-center justify-between gap-2 ${cardCls}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold truncate">{v.title}</p>
                    <p className="text-[10.5px] text-[#64748B]">{v.cost} Coins</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => store.redeemCoinsVoucher(v.title, v.cost)}
                  className="px-3 py-1.5 rounded-lg bg-[#2F50C1] text-white text-[11px] font-bold shrink-0"
                >
                  Redeem
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* History */}
        <div>
          <h3 className="text-[14px] font-bold mb-2">Earn & Spent History</h3>
          <div className={`rounded-[16px] border divide-y divide-slate-100 ${cardCls}`}>
            {coins.transactions.map((txn) => {
              const isCredit = txn.type === "coin_credit";
              return (
                <div
                  key={txn.id}
                  className="p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit
                          ? "bg-[#DCFCE7] text-[#16A34A]"
                          : "bg-[#FEE2E2] text-[#DC2626]"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold truncate">
                        {txn.description}
                      </p>
                      <p className="text-[10.5px] text-[#64748B]">
                        {txn.createdAt}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[13px] font-extrabold shrink-0 ${
                      isCredit ? "text-[#16A34A]" : "text-[#DC2626]"
                    }`}
                  >
                    {isCredit ? "+" : ""}
                    {txn.amount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
