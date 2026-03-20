import React, { useState, useEffect, useCallback } from "react";
import SearchableDropdown from "./SearchableDropdown";
import LedgerPanel from "./LedgerPanel";

function AddPaymentModal({ show, onClose, onConfirm, vendorBalances }) {
  const [showLedger, setShowLedger] = useState(false);
  const [tab, setTab] = useState("unpaid");
  const [paymentId, setPaymentId] = useState(21801);
  const [referenceCount, setReferenceCount] = useState(101);
  const [confirmAmount, setConfirmAmount] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedBills, setSelectedBills] = useState([]);

  const [form, setForm] = useState({
    date: "",
    reference: "",
    source: "",
    project: "",
    site: "",
    costType: "",
    vendor: "",
    balance: 0,
    narration: "",
    category: "Project",
    adjustType: "Against Bills",
  });

  const types = ["Against Bills", "Advances", "Petty Expenses"];

  // Load saved IDs from localStorage - runs only once
  useEffect(() => {
    const savedId = localStorage.getItem("paymentId");
    const savedRef = localStorage.getItem("referenceCount");
    if (savedId) setPaymentId(Number(savedId));
    if (savedRef) setReferenceCount(Number(savedRef));
  }, []);

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      const today = new Date().toISOString().split('T')[0];
      setForm({
        date: today,
        reference: `Cash-Feb-${referenceCount}`,
        source: "",
        project: "",
        site: "",
        costType: "",
        vendor: "",
        balance: 0,
        narration: "",
        category: "Project",
        adjustType: "Against Bills",
      });
      setShowLedger(false);
      setTab("unpaid");
      setConfirmAmount(0);
      setSelectedBills([]);
    }
  }, [show, referenceCount]);

  const updateField = useCallback((key, value) => {
    setForm(prev => {
      const updated = { ...prev, [key]: value };
      if (key === "vendor") {
        updated.balance = vendorBalances[value] || 0;
      }
      if (key === "adjustType") {
        updated.site = value === "Against Bills" ? "N/A" : "";
      }
      return updated;
    });
  }, [vendorBalances]);

  const handleSave = useCallback(() => {
    const nextId = paymentId + 1;
    const nextRef = referenceCount + 1;
    setPaymentId(nextId);
    setReferenceCount(nextRef);
    localStorage.setItem("paymentId", nextId);
    localStorage.setItem("referenceCount", nextRef);
  }, [paymentId, referenceCount]);

  const handleConfirmYes = useCallback(() => {
    const paymentData = {
      paymentId: `PAY${paymentId}`,
      vendor: form.vendor,
      date: form.date,
      reference: form.reference,
      source: form.source,
      project: form.project,
      site: form.site,
      costType: form.costType,
      balance: form.balance,
      settlementAmount: confirmAmount,
      adjustType: form.adjustType,
      narration: form.narration,
      category: form.category,
      mode: "N/A",
      selectedBills: selectedBills.map((b) => ({
        id: b.id,
        billNo: b.supBillNo,
        amount: b.billAmount,
        settleAmount: b.settleAmount || b.billAmount,
        outstanding: b.outstanding,
        site: b.site,
        supDate: b.supDate,
        pr: b.pr,
        po: b.po,
        grn: b.grn
      }))
    };
    
    onConfirm(paymentData);
    handleSave();
    setShowConfirm(false);
    onClose();
  }, [paymentId, form, confirmAmount, selectedBills, onConfirm, handleSave, onClose]);

  const handleConfirmNo = useCallback(() => setShowConfirm(false), []);

  const handleSaveClick = useCallback(() => {
    const requiredFields = ["date", "reference", "costType", "vendor", "source"];
    const missingFields = requiredFields.filter((field) => !form[field] || form[field] === "N/A");

    if (missingFields.length > 0) {
      alert(`Please fill all required fields: ${missingFields.join(", ")}`);
      return;
    }

    if (selectedBills.length === 0 && form.adjustType === "Against Bills") {
      alert("Please select at least one bill from ledger");
      return;
    }

    if (confirmAmount === 0) {
      alert("Please select bills to settle");
      return;
    }

    setShowConfirm(true);
  }, [form, selectedBills, confirmAmount]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div
        className={`bg-white h-[92vh] w-full flex flex-col rounded-xl shadow-xl transition-all ${
          showLedger ? "max-w-7xl" : "max-w-xl"
        }`}
      >
        {/* HEADER */}
        <div className="p-4 border-b flex justify-between items-center">
          {!showLedger ? (
            <>
              <h2 className="text-lg font-semibold">Add Payment</h2>
              <button onClick={onClose} className="text-xl font-bold hover:text-gray-600">✕</button>
            </>
          ) : (
            <div className="flex justify-between w-full items-center">
              <h2 className="text-lg font-semibold">Ledger - Select Bills</h2>
              <button onClick={() => setShowLedger(false)} className="text-xl font-bold hover:text-gray-600">✕</button>
            </div>
          )}
        </div>

        {/* ID + Reference */}
        <div className="px-4 pt-3">
          <div className="flex justify-between font-semibold">
            <span>ID : PAY{paymentId}</span>
            <span>{form.reference || `Cash-Feb-${referenceCount}`}</span>
          </div>
          <hr className="mt-2 border-gray-300" />
        </div>

        {/* BODY */}
        <div className="flex flex-1 overflow-hidden">
          {/* FORM */}
          <div className={`${showLedger ? "w-1/2 border-r" : "w-full"} p-4 overflow-y-auto`}>
            <div className="grid grid-cols-2 gap-4">
              {/* Date */}
              <div>
                <label className="block text-sm font-medium mb-1">Date *</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => updateField("date", e.target.value)}
                  className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Reference */}
              <div>
                <label className="block text-sm font-medium mb-1">Reference *</label>
                <input
                  value={form.reference}
                  onChange={(e) => updateField("reference", e.target.value)}
                  className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Category */}
              <div className="col-span-2 flex justify-center gap-6">
                {["Project", "General", "Equipment"].map((item) => (
                  <label key={item} className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={form.category === item}
                      onChange={() => updateField("category", item)}
                    />
                    {item}
                  </label>
                ))}
              </div>

              {/* Adjust Type */}
              <div className="col-span-2 flex justify-center gap-3">
                {types.map((t) => (
                  <button
                    key={t}
                    onClick={() => updateField("adjustType", t)}
                    className={`border px-3 py-1 rounded transition ${
                      form.adjustType === t 
                        ? "bg-blue-500 text-white" 
                        : "hover:bg-gray-100"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Source */}
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Source *</label>
                <SearchableDropdown
                  options={["MSP (Cash)", "MSP (Bank)", "CP - Cheque", "Online Transfers"]}
                  value={form.source}
                  onChange={(val) => updateField("source", val)}
                />
              </div>

              {/* Project */}
              {form.category === "Project" && (
                <div>
                  <label className="block text-sm font-medium mb-1">Project *</label>
                  <SearchableDropdown
                    options={["All", "Ak Office", "Cheran Nagar", "Phase II"]}
                    value={form.project}
                    onChange={(val) => updateField("project", val)}
                  />
                </div>
              )}

              {/* Site */}
              <div>
                <label className="block text-sm font-medium mb-1">Site *</label>
                <SearchableDropdown
                  options={["N/A", "N/U", "Site A"]}
                  value={form.site}
                  onChange={(val) => updateField("site", val)}
                />
              </div>

              {/* Cost Type */}
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Cost Type *</label>
                <SearchableDropdown
                  options={["Electricity", "Labour", "Materials", "Marketing"]}
                  value={form.costType}
                  onChange={(val) => updateField("costType", val)}
                />
              </div>

              {/* Vendor */}
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Vendor *</label>
                <SearchableDropdown
                  options={Object.keys(vendorBalances)}
                  value={form.vendor}
                  onChange={(val) => updateField("vendor", val)}
                />
              </div>

              {/* Main Account Balance */}
              <div className="col-span-2 bg-blue-100 p-3 rounded flex justify-between items-center">
                <div>
                  <p className="text-sm">Main Account Balance</p>
                  <p className="font-semibold text-lg">₹ {form.balance.toLocaleString()}</p>
                </div>
                {form.adjustType === "Against Bills" && (
                  <button
                    onClick={() => setShowLedger(true)}
                    className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
                  >
                    Go to Ledger
                  </button>
                )}
              </div>

              {/* Narration */}
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Narration</label>
                <textarea
                  value={form.narration}
                  onChange={(e) => updateField("narration", e.target.value)}
                  className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows="3"
                />
              </div>
            </div>
          </div>

          {/* LEDGER PANEL */}
          {showLedger && (
            <div className="w-1/2 flex flex-col">
              <div className="flex gap-4 p-4 border-b">
                <button
                  onClick={() => setTab("unpaid")}
                  className={`px-3 py-1 rounded transition ${
                    tab === "unpaid" 
                      ? "bg-blue-500 text-white" 
                      : "border hover:bg-gray-100"
                  }`}
                >
                  Unpaid Bills
                </button>
                <button
                  onClick={() => setTab("paid")}
                  className={`px-3 py-1 rounded transition ${
                    tab === "paid" 
                      ? "bg-blue-500 text-white" 
                      : "border hover:bg-gray-100"
                  }`}
                >
                  Paid Bills
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {tab === "unpaid" && (
                  <LedgerPanel 
                    onSelectTotal={setConfirmAmount} 
                    onSelectedBills={setSelectedBills}
                    selectedBills={selectedBills}
                  />
                )}
                {tab === "paid" && (
                  <div className="text-center text-gray-400 mt-20">
                    No paid bills to display
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className={`border-t p-4 flex justify-end gap-4 ${showLedger ? "w-full" : ""}`}>
          <button 
            onClick={onClose} 
            className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400 transition"
          >
            Cancel
          </button>
          <button 
            onClick={handleSaveClick} 
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
          >
            Save
          </button>
          <button className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition">
            Save & Print
          </button>
        </div>
      </div>

      {/* CONFIRMATION MODAL */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 text-center shadow-xl">
            <h3 className="text-lg font-semibold mb-4">Confirm Payment</h3>
            <p className="mb-2">
              Create payment of
              <span className="text-red-500 font-bold text-lg ml-2">
                ₹{confirmAmount.toLocaleString()}
              </span>
            </p>
            <p className="mb-4 text-gray-600">
              for {form.vendor} via {form.source || "MSP(Cash)"}
            </p>
            <div className="flex justify-center gap-4">
              <button 
                onClick={handleConfirmNo} 
                className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400 transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleConfirmYes} 
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddPaymentModal;