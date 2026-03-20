import React, { useState, useEffect, useCallback, useMemo } from "react";
import AddPaymentModal from "./components/AddPaymentModal";
import EditPaymentModal from "./components/EditPaymentModal";

function App() {
  const [showModal, setShowModal] = useState(false);
  const [data, setData] = useState([]);
  const [editModal, setEditModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    source: "All",
    costType: "All",
    group: "All",
    project: "All",
    site: "All"
  });

  const vendorBalances = {
    "A ONE READYMIX CONCRETE": 10000,
    "A1 STEELS": 15000,
    "Aadhav Timbers": 12000,
    "AALLS ENTERPRISES": 5000,
    "ABIRAMI HOLLEW BLOCK": 8000,
    "VEL HARDWARES": 28000.72,
  };

  // Load initial data from localStorage
  useEffect(() => {
    const savedData = localStorage.getItem("paymentData");
    if (savedData) {
      setData(JSON.parse(savedData));
    } else {
      // Initialize with default data
      initializeDefaultData();
    }
  }, []);

  const initializeDefaultData = () => {
    const defaultData = [
      {
        id: 1,
        admin: "Admin",
        auditor: "Auditor",
        paymentId: "PAY21801",
        date: "2026-02-15",
        reference: "Cash-Feb-101",
        vendor: "A ONE READYMIX CONCRETE",
        receipt: 0,
        payment: 5000,
        balance: 5000,
        source: "MSP(Cash)",
        mode: "N/A",
        type: "Against Bills",
        project: "Ak Office",
        site: "N/A",
        costType: "Materials",
        category: "Project",
        adjustType: "Against Bills",
        narration: "Material payment",
        selectedBills: [
          {
            id: 1,
            billNo: "2437",
            amount: 312,
            settleAmount: 312,
            outstanding: 312,
            site: "RA-GEN",
            supDate: "27-01-2026",
            pr: "jan/216",
            po: "jan/212",
            grn: "jan/171"
          },
          {
            id: 2,
            billNo: "2392",
            amount: 1340,
            settleAmount: 1340,
            outstanding: 1340,
            site: "GMR Infra",
            supDate: "22-01-2026",
            pr: "Jan/163",
            po: "Jan/149",
            grn: "Jan/153"
          }
        ]
      },
      {
        id: 0,
        admin: "-",
        auditor: "-",
        paymentId: "-",
        date: "-",
        reference: "-",
        vendor: "-",
        receipt: 0,
        payment: 0,
        balance: 0,
        source: "-",
        mode: "-",
        type: "-",
        project: "-",
        site: "-",
        costType: "-",
        category: "-",
        adjustType: "-",
        narration: "-",
        selectedBills: []
      }
    ];
    setData(defaultData);
  };

  // Save data to localStorage
  useEffect(() => {
    if (data.length > 0) {
      localStorage.setItem("paymentData", JSON.stringify(data));
    }
  }, [data]);

  // Calculate vendor total payments
  const getVendorTotalPayments = useCallback((vendor, excludeId = null) => {
    return data
      .filter(d => d.id !== 0 && d.vendor === vendor && d.id !== excludeId)
      .reduce((sum, d) => sum + (d.payment || 0), 0);
  }, [data]);

  // Calculate balance for a payment
  const calculateBalance = useCallback((vendor, currentPayment, excludeId = null) => {
    const vendorBalance = vendorBalances[vendor] || 0;
    const otherPayments = getVendorTotalPayments(vendor, excludeId);
    return vendorBalance - otherPayments - currentPayment;
  }, [vendorBalances, getVendorTotalPayments]);

  // Handle add payment
  const handleAddPayment = useCallback((newPayment) => {
    setData((prevData) => {
      const defaultRow = prevData.find((d) => d.id === 0);
      const otherRows = prevData.filter((d) => d.id !== 0);

      const newBalance = calculateBalance(
        newPayment.vendor, 
        newPayment.settlementAmount
      );

      const newRow = {
        id: Date.now(),
        admin: "Admin",
        auditor: "Auditor",
        paymentId: newPayment.paymentId,
        date: newPayment.date,
        reference: newPayment.reference,
        vendor: newPayment.vendor,
        receipt: 0,
        payment: newPayment.settlementAmount,
        balance: newBalance,
        source: newPayment.source || "MSP(Cash)",
        mode: newPayment.mode || "N/A",
        type: newPayment.adjustType,
        project: newPayment.project || "All",
        site: newPayment.site || "N/A",
        costType: newPayment.costType,
        category: newPayment.category,
        adjustType: newPayment.adjustType,
        narration: newPayment.narration,
        selectedBills: newPayment.selectedBills || []
      };

      return [...otherRows, newRow, defaultRow].filter(Boolean);
    });
    setShowModal(false);
  }, [calculateBalance]);

  // Handle update payment
  const handleUpdateRow = useCallback((updatedRow) => {
    setData((prev) =>
      prev.map((row) => {
        if (row.id === updatedRow.id) {
          const newBalance = calculateBalance(
            row.vendor,
            updatedRow.payment,
            row.id
          );

          return {
            ...row,
            ...updatedRow,
            balance: newBalance,
            payment: updatedRow.payment,
            selectedBills: updatedRow.selectedBills
          };
        }
        return row;
      })
    );
    setEditModal(false);
  }, [calculateBalance]);

  // Handle delete payment
  const handleDeletePayment = useCallback((paymentToDelete) => {
    if (window.confirm(`Are you sure you want to delete payment ${paymentToDelete.paymentId}?`)) {
      setData((prevData) => {
        const filteredData = prevData.filter(item => item.id !== paymentToDelete.id);
        const defaultRow = filteredData.find(item => item.id === 0);
        const otherRows = filteredData.filter(item => item.id !== 0);
        
        // Recalculate balances for remaining payments
        const updatedRows = otherRows.map(row => {
          const newBalance = calculateBalance(
            row.vendor,
            row.payment,
            row.id
          );
          return { ...row, balance: newBalance };
        });
        
        return [...updatedRows, defaultRow].filter(Boolean);
      });
      setEditModal(false);
    }
  }, [calculateBalance]);

  // Handle row click
  const handleRowClick = useCallback((item) => {
    if (item.id === 0) return;
    setSelectedRow(item);
    setEditModal(true);
  }, []);

  // Handle filter change
  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  // Filtered data
  const filteredData = useMemo(() => {
    let filtered = data.filter(item => item.id !== 0);
    
    if (filters.from) {
      filtered = filtered.filter(item => item.date >= filters.from);
    }
    if (filters.to) {
      filtered = filtered.filter(item => item.date <= filters.to);
    }
    if (filters.source !== "All") {
      filtered = filtered.filter(item => item.source === filters.source);
    }
    if (filters.costType !== "All") {
      filtered = filtered.filter(item => item.costType === filters.costType);
    }
    if (filters.project !== "All") {
      filtered = filtered.filter(item => item.project === filters.project);
    }
    if (filters.site !== "All") {
      filtered = filtered.filter(item => item.site === filters.site);
    }
    
    return filtered;
  }, [data, filters]);

  // Calculate totals
  const totals = useMemo(() => {
    const receipts = filteredData.reduce((sum, d) => sum + (d.receipt || 0), 0);
    const payments = filteredData.reduce((sum, d) => sum + (d.payment || 0), 0);
    const balances = filteredData.reduce((sum, d) => sum + (d.balance || 0), 0);
    return { receipts, payments, balances };
  }, [filteredData]);

  // Get unique values for filters
  const filterOptions = useMemo(() => {
    const sources = [...new Set(data.filter(d => d.id !== 0).map(d => d.source))];
    const costTypes = [...new Set(data.filter(d => d.id !== 0).map(d => d.costType))];
    const projects = [...new Set(data.filter(d => d.id !== 0).map(d => d.project))];
    const sites = [...new Set(data.filter(d => d.id !== 0).map(d => d.site))];
    return { sources, costTypes, projects, sites };
  }, [data]);

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">DAY BOOK</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setShowModal(true)}
            className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition"
          >
            Add Payment
          </button>
          <button className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition">
            Add Receipt
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow mb-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <div>
          <label className="text-sm font-medium">From</label>
          <input 
            type="date" 
            value={filters.from}
            onChange={(e) => handleFilterChange("from", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          />
        </div>
        <div>
          <label className="text-sm font-medium">To</label>
          <input 
            type="date" 
            value={filters.to}
            onChange={(e) => handleFilterChange("to", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Source</label>
          <select 
            value={filters.source}
            onChange={(e) => handleFilterChange("source", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          >
            <option>All</option>
            {filterOptions.sources.map(source => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Cost Type</label>
          <select 
            value={filters.costType}
            onChange={(e) => handleFilterChange("costType", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          >
            <option>All</option>
            {filterOptions.costTypes.map(type => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Group</label>
          <select 
            value={filters.group}
            onChange={(e) => handleFilterChange("group", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          >
            <option>All</option>
            <option>Project</option>
            <option>General</option>
            <option>Equipment</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Project</label>
          <select 
            value={filters.project}
            onChange={(e) => handleFilterChange("project", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          >
            <option>All</option>
            {filterOptions.projects.map(project => (
              <option key={project}>{project}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Site</label>
          <select 
            value={filters.site}
            onChange={(e) => handleFilterChange("site", e.target.value)}
            className="w-full border p-2 rounded-md mt-1"
          >
            <option>All</option>
            {filterOptions.sites.map(site => (
              <option key={site}>{site}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="min-w-full text-sm text-left">
          <thead className="bg-gray-200 sticky top-0">
            <tr>
              {[
                "S.No", "Admin", "Auditor", "Payment ID", "Date", "Vendor",
                "Receipt", "Payment", "Balance", "Source", "Mode", "Type",
                "Cost Type", "Project", "Site"
              ].map((th) => (
                <th key={th} className="p-3 font-semibold whitespace-nowrap">{th}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.length > 0 ? (
              filteredData.map((item, index) => (
                <tr
                  key={item.id}
                  onClick={() => handleRowClick(item)}
                  className="border-t hover:bg-gray-50 cursor-pointer transition"
                >
                  <td className="p-3">{index + 1}</td>
                  <td className="p-3">{item.admin}</td>
                  <td className="p-3">{item.auditor}</td>
                  <td className="p-3 font-mono text-xs">{item.paymentId}</td>
                  <td className="p-3">{item.date}</td>
                  <td className="p-3 max-w-[150px] truncate" title={item.vendor}>{item.vendor}</td>
                  <td className="p-3 text-green-600">₹{item.receipt?.toLocaleString()}</td>
                  <td className="p-3 text-red-600">₹{item.payment?.toLocaleString()}</td>
                  <td className="p-3">₹{item.balance?.toLocaleString()}</td>
                  <td className="p-3">{item.source}</td>
                  <td className="p-3">{item.mode}</td>
                  <td className="p-3">{item.type}</td>
                  <td className="p-3">{item.costType}</td>
                  <td className="p-3">{item.project}</td>
                  <td className="p-3">{item.site}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="15" className="p-8 text-center text-gray-500">
                  No payments found
                </td>
              </tr>
            )}

            {/* Total row */}
            {filteredData.length > 0 && (
              <tr className="border-t bg-blue-100 font-semibold sticky bottom-0">
                <td className="p-3">Total</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3 text-green-600">₹{totals.receipts.toLocaleString()}</td>
                <td className="p-3 text-red-600">₹{totals.payments.toLocaleString()}</td>
                <td className="p-3">₹{totals.balances.toLocaleString()}</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
                <td className="p-3">-</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      <EditPaymentModal
        show={editModal}
        rowData={selectedRow}
        onClose={() => setEditModal(false)}
        onSave={handleUpdateRow}
        onDelete={handleDeletePayment}
        vendorBalances={vendorBalances}
      />

      <AddPaymentModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={handleAddPayment}
        vendorBalances={vendorBalances}
      />
    </div>
  );
}

export default App;