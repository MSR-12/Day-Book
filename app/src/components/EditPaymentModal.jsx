import React, { useState, useEffect } from "react";

function EditPaymentModal({ show, onClose, rowData, onSave, onDelete, vendorBalances }) {
  const [form, setForm] = useState({});
  const [paymentType, setPaymentType] = useState("full");
  const [showNarration, setShowNarration] = useState(false);
  const [showReconciliation, setShowReconciliation] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Load data once
  useEffect(() => {
    if (rowData) {
      // Make a deep copy to avoid mutations
      const initialForm = JSON.parse(JSON.stringify(rowData));
      
      // Initialize settleAmount if not present
      if (initialForm.selectedBills && initialForm.selectedBills.length > 0) {
        initialForm.selectedBills = initialForm.selectedBills.map(bill => ({
          ...bill,
          settleAmount: bill.settleAmount || bill.billAmount || bill.amount || 0,
          settlementType: bill.settlementType || (bill.settleAmount === (bill.billAmount || bill.amount) ? "Full Payment" : "Partial Payment")
        }));
        
        // Calculate total payment
        const totalPayment = initialForm.selectedBills.reduce(
          (sum, bill) => sum + (bill.settleAmount || 0), 
          0
        );
        initialForm.payment = totalPayment;
        
        // Determine if all bills are fully settled
        const allFull = initialForm.selectedBills.every(
          bill => bill.settleAmount === (bill.billAmount || bill.amount)
        );
        setPaymentType(allFull ? "full" : "partial");
      }
      
      setForm(initialForm);
    }
  }, [rowData]);

  if (!show) return null;

  // Calculate totals
  const totalBillAmount = form.selectedBills?.reduce(
    (sum, b) => sum + (b.billAmount || b.amount || 0),
    0
  ) || 0;

  const totalOutstanding = form.selectedBills?.reduce(
    (sum, b) => sum + ((b.outstanding || b.billAmount || b.amount || 0) - (b.settleAmount || 0)),
    0
  ) || 0;

  // Handle FULL Payment
  const handleFullPayment = () => {
    const updatedBills = form.selectedBills?.map((b) => ({
      ...b,
      settleAmount: b.billAmount || b.amount || 0,
      settlementType: "Full Payment"
    })) || [];

    const total = updatedBills.reduce((sum, b) => sum + (b.settleAmount || 0), 0);

    setPaymentType("full");
    setForm((prev) => ({
      ...prev,
      selectedBills: updatedBills,
      payment: total,
    }));
  };

  // Handle PARTIAL
  const handlePartialPayment = () => {
    setPaymentType("partial");
  };

  // Handle Amount Change
  const handleAmountChange = (index, value) => {
    const numValue = Number(value);
    const bill = form.selectedBills[index];
    const maxAmount = bill.billAmount || bill.amount || 0;
    
    if (isNaN(numValue)) return;
    
    if (numValue > maxAmount) {
      alert(`Cannot exceed bill amount of ₹${maxAmount.toLocaleString()}`);
      return;
    }
    
    if (numValue < 0) {
      alert("Amount cannot be negative");
      return;
    }
    
    const updated = [...form.selectedBills];
    updated[index] = {
      ...updated[index],
      settleAmount: numValue || 0,
      settlementType: numValue === maxAmount ? "Full Payment" : "Partial Payment"
    };

    const total = updated.reduce((sum, b) => sum + (b.settleAmount || 0), 0);

    setForm({
      ...form,
      selectedBills: updated,
      payment: total,
    });
  };

  // Handle Settlement Type Change
  const handleSettlementTypeChange = (index, type) => {
    const bill = form.selectedBills[index];
    const maxAmount = bill.billAmount || bill.amount || 0;
    
    const updated = [...form.selectedBills];
    if (type === "Full Payment") {
      updated[index] = {
        ...updated[index],
        settleAmount: maxAmount,
        settlementType: "Full Payment"
      };
    } else if (type === "Partial Payment") {
      updated[index] = {
        ...updated[index],
        settleAmount: 0,
        settlementType: "Partial Payment"
      };
    }
    
    const total = updated.reduce((sum, b) => sum + (b.settleAmount || 0), 0);
    
    setForm({
      ...form,
      selectedBills: updated,
      payment: total,
    });
  };

  // Handle Delete
  const handleDelete = () => {
    if (onDelete) {
      onDelete(form);
    }
    onClose();
  };

  // Save
  const handleSave = () => {
    // Calculate new balance based on vendor balance
    const vendorBalance = vendorBalances?.[form.vendor] || 0;
    const otherPayments = 0; // This should be calculated from all payments for this vendor
    const newBalance = vendorBalance - otherPayments - (form.payment || 0);

    onSave({
      ...form,
      balance: newBalance,
      payment: form.payment,
      selectedBills: form.selectedBills
    });

    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
        <div className="bg-white w-[1300px] rounded-xl shadow-lg p-6 max-h-[90vh] overflow-y-auto">
          
          {/* HEADER */}
          <div className="flex justify-between items-center mb-4 border-b pb-4">
            <h2 className="text-xl font-bold">Edit Payment</h2>
            <button 
              onClick={onClose} 
              className="text-2xl font-bold hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
            >
              ✕
            </button>
          </div>

          {/* Payment Info Bar */}
          <div className="bg-gray-50 p-4 rounded-lg mb-6 grid grid-cols-4 gap-4">
            <div>
              <label className="text-sm text-gray-600">Payment ID</label>
              <p className="font-semibold text-lg">{form.paymentId}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600">Reference</label>
              <p className="font-semibold text-lg">{form.reference}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600">Date</label>
              <p className="font-semibold text-lg">{form.date}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600">Category</label>
              <p className="font-semibold text-lg">{form.category || "Project"}</p>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column - Bill Details */}
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3">Bill Information</h3>
                
                {form.selectedBills && form.selectedBills.length > 0 ? (
                  <div className="space-y-4">
                    {form.selectedBills.map((bill, index) => (
                      <div key={index} className="border rounded-lg p-4 bg-white">
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div>
                            <label className="text-xs text-gray-600">Bill No.</label>
                            <p className="font-mono font-semibold">{bill.billNo}</p>
                          </div>
                          <div>
                            <label className="text-xs text-gray-600">Date</label>
                            <p>{bill.supDate || bill.date || "-"}</p>
                          </div>
                          <div>
                            <label className="text-xs text-gray-600">Site</label>
                            <p className="text-sm">{bill.site || "-"}</p>
                          </div>
                          <div>
                            <label className="text-xs text-gray-600">PO</label>
                            <p className="text-sm">{bill.po || "-"}</p>
                          </div>
                          <div>
                            <label className="text-xs text-gray-600">GRN</label>
                            <p className="text-sm">{bill.grn || "-"}</p>
                          </div>
                          <div>
                            <label className="text-xs text-gray-600">PR</label>
                            <p className="text-sm">{bill.pr || "-"}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 pt-3 border-t">
                          <div>
                            <label className="text-xs text-gray-600">Bill Amount</label>
                            <p className="font-semibold text-green-600">
                              ₹ {(bill.billAmount || bill.amount || 0).toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <label className="text-xs text-gray-600">Outstanding Amount</label>
                            <p className="font-semibold text-orange-600">
                              ₹ {((bill.outstanding || bill.billAmount || bill.amount || 0) - (bill.settleAmount || 0)).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        
                        <div className="mt-3">
                          <label className="text-xs text-gray-600 block mb-2">Settlement Type</label>
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleSettlementTypeChange(index, "Full Payment")}
                              className={`px-3 py-1 text-sm rounded ${
                                bill.settlementType === "Full Payment"
                                  ? "bg-green-500 text-white"
                                  : "border hover:bg-gray-50"
                              }`}
                            >
                              Full Payment
                            </button>
                            <button
                              onClick={() => handleSettlementTypeChange(index, "Partial Payment")}
                              className={`px-3 py-1 text-sm rounded ${
                                bill.settlementType === "Partial Payment"
                                  ? "bg-orange-500 text-white"
                                  : "border hover:bg-gray-50"
                              }`}
                            >
                              Partial Payment
                            </button>
                          </div>
                        </div>
                        
                        <div className="mt-3">
                          <label className="text-xs text-gray-600 block mb-2">Paid Amount</label>
                          <input
                            type="number"
                            value={bill.settleAmount || 0}
                            onChange={(e) => handleAmountChange(index, e.target.value)}
                            className="w-full border rounded p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter amount"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No bills associated with this payment</p>
                )}
              </div>
            </div>

            {/* Right Column - Summary and Actions */}
            <div className="space-y-4">
              {/* Payment Details Card */}
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg">
                <h3 className="font-semibold mb-3">Payment Details</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-gray-600">Source</label>
                    <p className="font-semibold">{form.source || "-"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Mode</label>
                    <p className="font-semibold">{form.mode || "N/A"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Type</label>
                    <p className="font-semibold">{form.type || form.adjustType || "-"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Cost Type</label>
                    <p className="font-semibold">{form.costType || "-"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Site</label>
                    <p className="font-semibold">{form.site || "-"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Project</label>
                    <p className="font-semibold">{form.project || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Payment Summary */}
              <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg">
                <h3 className="font-semibold mb-3">Payment Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Bills:</span>
                    <span className="font-semibold">₹ {totalBillAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Outstanding:</span>
                    <span className="font-semibold text-orange-600">₹ {totalOutstanding.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t">
                    <span className="font-semibold">Total Payment:</span>
                    <span className="font-bold text-lg text-green-600">₹ {(form.payment || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3">Actions</h3>
                <div className="flex gap-3 mb-4">
                  <button
                    onClick={handleFullPayment}
                    className={`flex-1 px-4 py-2 rounded transition ${
                      paymentType === "full" 
                        ? "bg-blue-500 text-white" 
                        : "border hover:bg-gray-100"
                    }`}
                  >
                    Full Payment (All Bills)
                  </button>
                  <button
                    onClick={handlePartialPayment}
                    className={`flex-1 px-4 py-2 rounded transition ${
                      paymentType === "partial" 
                        ? "bg-blue-500 text-white" 
                        : "border hover:bg-gray-100"
                    }`}
                  >
                    Partial Payment
                  </button>
                </div>
                
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowNarration(!showNarration)}
                    className="flex-1 px-4 py-2 border rounded hover:bg-gray-100 transition"
                  >
                    {showNarration ? "Hide" : "Show"} Narration
                  </button>
                  <button
                    onClick={() => setShowReconciliation(!showReconciliation)}
                    className="flex-1 px-4 py-2 border rounded hover:bg-gray-100 transition"
                  >
                    {showReconciliation ? "Hide" : "Show"} Reconciliation
                  </button>
                </div>
              </div>

              {/* Narration Section */}
              {showNarration && (
                <div className="bg-white border rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Narration</h3>
                  <textarea
                    value={form.narration || ""}
                    onChange={(e) => setForm(prev => ({ ...prev, narration: e.target.value }))}
                    className="w-full border rounded p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="4"
                    placeholder="Add narration..."
                  />
                </div>
              )}

              {/* Reconciliation Section */}
              {showReconciliation && (
                <div className="bg-white border rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Reconciliation</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Vendor Balance:</span>
                      <span>₹ {(vendorBalances?.[form.vendor] || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Previous Payments:</span>
                      <span className="text-red-600">- ₹ {(form.previousPayments || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Current Payment:</span>
                      <span className="text-red-600">- ₹ {(form.payment || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t font-semibold">
                      <span>Remaining Balance:</span>
                      <span className="text-green-600">₹ {((vendorBalances?.[form.vendor] || 0) - (form.previousPayments || 0) - (form.payment || 0)).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Vendor & Additional Info */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3">Additional Information</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-gray-600">Vendor</label>
                    <p className="font-semibold">{form.vendor || "-"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Admin</label>
                    <p>{form.admin || "Admin"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Auditor</label>
                    <p>{form.auditor || "Auditor"}</p>
                  </div>
                  <div>
                    <label className="text-gray-600">Receipt</label>
                    <p className="text-green-600">₹ {(form.receipt || 0).toLocaleString()}</p>
                  </div>
                  <div className="col-span-2">
                    <label className="text-gray-600">Balance After Payment</label>
                    <p className="font-semibold text-blue-600">₹ {((form.balance || 0) - (form.payment || 0)).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-between gap-3 mt-6 pt-4 border-t">
            <button 
              onClick={() => setShowDeleteConfirm(true)}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              Delete Payment
            </button>
            <div className="flex gap-3">
              <button 
                onClick={onClose} 
                className="px-6 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave} 
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                Update Payment
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg p-6 w-96 shadow-xl">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Payment</h3>
              <p className="text-sm text-gray-500 mb-4">
                Are you sure you want to delete this payment? 
                <br />
                <span className="font-semibold">Payment ID: {form.paymentId}</span>
                <br />
                <span className="font-semibold">Amount: ₹{(form.payment || 0).toLocaleString()}</span>
                <br />
                This action cannot be undone.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  Delete Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default EditPaymentModal;