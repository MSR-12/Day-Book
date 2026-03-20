import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";

const billsData = [
  { id: 1, site: "RA-GEN", supBillNo: "2437", supDate: "27-01-2026", pr: "jan/216", po: "jan/212", grn: "jan/171", billAmount: 312, outstanding: 312 },
  { id: 2, site: "GMR Infra", supBillNo: "2392", supDate: "22-01-2026", pr: "Jan/163", po: "Jan/149", grn: "Jan/153", billAmount: 1340, outstanding: 1340 },
  { id: 3, site: "ABC Constructions", supBillNo: "2451", supDate: "25-01-2026", pr: "Jan/220", po: "Jan/205", grn: "Jan/190", billAmount: 780, outstanding: 780 },
  { id: 4, site: "XYZ Builders", supBillNo: "2460", supDate: "28-01-2026", pr: "Jan/225", po: "Jan/210", grn: "Jan/195", billAmount: 1560, outstanding: 1560 },
  { id: 5, site: "LMN Supplies", supBillNo: "2472", supDate: "29-01-2026", pr: "Jan/230", po: "Jan/215", grn: "Jan/200", billAmount: 950, outstanding: 950 },
];

function LedgerPanel({ onSelectTotal, onSelectedBills, selectedBills: externalSelectedBills = [] }) {
  const [selectedBills, setSelectedBills] = useState([]);
  const [amounts, setAmounts] = useState({});
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState("");
  const isInitialMount = useRef(true);
  const prevExternalBillsRef = useRef([]);
  const prevSettlementTotalRef = useRef(0);
  const prevSelectedBillsRef = useRef([]);

  // Initialize from external selected bills - runs only when externalSelectedBills changes
  useEffect(() => {
    // Check if externalSelectedBills actually changed
    const externalBillsString = JSON.stringify(externalSelectedBills);
    const prevBillsString = JSON.stringify(prevExternalBillsRef.current);
    
    if (externalBillsString !== prevBillsString) {
      prevExternalBillsRef.current = externalSelectedBills;
      
      if (externalSelectedBills.length > 0) {
        setSelectedBills(externalSelectedBills);
        const initialAmounts = {};
        externalSelectedBills.forEach(bill => {
          initialAmounts[bill.id] = bill.settleAmount || bill.outstanding;
        });
        setAmounts(initialAmounts);
      } else if (isInitialMount.current) {
        setSelectedBills([]);
        setAmounts({});
      }
      isInitialMount.current = false;
    }
  }, [externalSelectedBills]);

  // Calculate totals using useMemo
  const settlementTotal = useMemo(() => {
    return selectedBills.reduce((sum, bill) => {
      const amt = amounts[bill.id] ?? bill.outstanding;
      return sum + Math.min(amt, bill.outstanding);
    }, 0);
  }, [selectedBills, amounts]);

  const totalOutstanding = useMemo(() => {
    return selectedBills.reduce((sum, bill) => {
      const paid = amounts[bill.id] ?? bill.outstanding;
      return sum + (bill.outstanding - Math.min(paid, bill.outstanding));
    }, 0);
  }, [selectedBills, amounts]);

  const totalBillAmount = useMemo(() => {
    return selectedBills.reduce((sum, b) => sum + b.billAmount, 0);
  }, [selectedBills]);

  // Prepare bills with settle amounts
  const billsWithSettleAmount = useMemo(() => {
    return selectedBills.map(bill => ({
      ...bill,
      settleAmount: amounts[bill.id] || bill.outstanding
    }));
  }, [selectedBills, amounts]);

  // Notify parent about settlement total - only when value actually changes
  useEffect(() => {
    if (onSelectTotal && settlementTotal !== prevSettlementTotalRef.current) {
      prevSettlementTotalRef.current = settlementTotal;
      onSelectTotal(settlementTotal);
    }
  }, [settlementTotal, onSelectTotal]);

  // Notify parent about selected bills - only when bills actually change
  useEffect(() => {
    if (onSelectedBills) {
      const billsString = JSON.stringify(billsWithSettleAmount);
      const prevBillsString = JSON.stringify(prevSelectedBillsRef.current);
      
      if (billsString !== prevBillsString) {
        prevSelectedBillsRef.current = billsWithSettleAmount;
        onSelectedBills(billsWithSettleAmount);
      }
    }
  }, [billsWithSettleAmount, onSelectedBills]);

  // Toggle bill selection
  const toggleBill = useCallback((bill) => {
    setSelectedBills(prev => {
      const isSelected = prev.some((b) => b.id === bill.id);
      
      if (isSelected) {
        // Remove bill
        setAmounts(prevAmounts => {
          const copy = { ...prevAmounts };
          delete copy[bill.id];
          return copy;
        });
        setErrors(prevErrors => {
          const copy = { ...prevErrors };
          delete copy[bill.id];
          return copy;
        });
        return prev.filter((b) => b.id !== bill.id);
      } else {
        // Add bill
        setAmounts(prev => ({
          ...prev,
          [bill.id]: bill.outstanding,
        }));
        return [...prev, {
          ...bill,
          settleAmount: bill.outstanding
        }];
      }
    });
  }, []);

  // Handle amount change
  const handleAmountChange = useCallback((id, value) => {
    const num = Number(value) || 0;
    const bill = selectedBills.find((b) => b.id === id);
    if (!bill) return;

    if (num > bill.outstanding) {
      setErrors(prev => ({
        ...prev,
        [id]: `Cannot exceed ₹${bill.outstanding}`,
      }));
      return;
    } else {
      setErrors(prev => ({
        ...prev,
        [id]: "",
      }));
    }

    setAmounts(prev => ({
      ...prev,
      [id]: num,
    }));
  }, [selectedBills]);

  // Search filter
  const filteredBills = useMemo(() => {
    return billsData.filter((bill) =>
      bill.supBillNo.toLowerCase().includes(search.toLowerCase()) ||
      bill.site.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-4 bg-white border-b sticky top-0 z-10">
        <p className="text-sm font-semibold">
          Available Bills ({filteredBills.length})
        </p>
        <input
          type="text"
          placeholder="Search by bill no or site..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border px-3 py-1.5 rounded-md text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Bills List */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredBills.map((bill) => {
          const active = selectedBills.some((b) => b.id === bill.id);
          const currentAmount = amounts[bill.id] !== undefined ? amounts[bill.id] : bill.outstanding;

          return (
            <div
              key={bill.id}
              className={`relative rounded-xl p-4 mb-4 transition-all ${
                active
                  ? "border-2 border-blue-500 shadow-md bg-blue-50"
                  : "border border-gray-200 bg-white hover:shadow-md"
              }`}
            >
              {/* Toggle Switch */}
              <button
                onClick={() => toggleBill(bill)}
                className={`absolute -top-3 right-4 w-14 h-7 rounded-full flex items-center px-1 transition ${
                  active ? "bg-green-500" : "bg-gray-300"
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    active ? "translate-x-7" : ""
                  }`}
                />
              </button>

              {/* Bill Info */}
              <div className="flex justify-between">
                <div className="space-y-1 text-sm">
                  <p><span className="font-semibold">Site:</span> {bill.site}</p>
                  <p><span className="font-semibold">Bill No:</span> {bill.supBillNo}</p>
                  <p><span className="font-semibold">Date:</span> {bill.supDate}</p>
                  <p><span className="font-semibold">Bill Amount:</span> ₹{bill.billAmount.toLocaleString()}</p>
                  <p><span className="font-semibold">Outstanding:</span> ₹{bill.outstanding.toLocaleString()}</p>
                </div>

                <div className="space-y-1 text-sm">
                  <p><span className="font-semibold">PR:</span> {bill.pr}</p>
                  <p><span className="font-semibold">PO:</span> {bill.po}</p>
                  <p><span className="font-semibold">GRN:</span> {bill.grn}</p>
                </div>
              </div>

              {/* Payment Controls */}
              {active && (
                <div className="mt-4 pt-3 border-t">
                  <div className="flex gap-3 items-center">
                    <select
                      value={
                        currentAmount === bill.outstanding
                          ? "full"
                          : currentAmount === 0
                          ? "none"
                          : "partial"
                      }
                      onChange={(e) => {
                        if (e.target.value === "full") {
                          handleAmountChange(bill.id, bill.outstanding);
                        } else if (e.target.value === "none") {
                          handleAmountChange(bill.id, 0);
                        }
                      }}
                      className="border px-3 py-1.5 rounded-md text-sm"
                    >
                      <option value="partial">Partial</option>
                      <option value="full">Full Amount</option>
                      <option value="none">None</option>
                    </select>

                    <input
                      type="number"
                      placeholder="Enter amount"
                      value={currentAmount || ""}
                      onChange={(e) =>
                        handleAmountChange(bill.id, e.target.value)
                      }
                      className="border px-3 py-1.5 rounded-md text-sm flex-1"
                    />
                  </div>

                  {errors[bill.id] && (
                    <span className="text-red-500 text-sm mt-2 block">
                      {errors[bill.id]}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Summary Section */}
        {selectedBills.length > 0 && (
          <>
            <div className="border-t my-4" />
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
              <h3 className="font-semibold text-lg mb-3">Payment Summary</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Selected Bills</p>
                  <p className="text-xl font-bold">{selectedBills.length}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Bill Amount</p>
                  <p className="text-xl font-bold">₹{totalBillAmount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Remaining Outstanding</p>
                  <p className="text-xl font-bold text-orange-600">₹{totalOutstanding.toLocaleString()}</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-blue-200">
                <div className="flex justify-between items-center">
                  <p className="text-sm font-semibold">Total Settlement Amount</p>
                  <p className="text-2xl font-bold text-green-600">₹{settlementTotal.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LedgerPanel;