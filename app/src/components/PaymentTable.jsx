import React, { useState } from "react";

const PaymentTable = ({ payments, deletePayment, editPayment }) => {
  const [search, setSearch] = useState("");
  const [filterSource, setFilterSource] = useState("");
  const [filterCost, setFilterCost] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const filtered = payments.filter(p =>
    p.vendor.toLowerCase().includes(search.toLowerCase()) &&
    (filterSource ? p.source === filterSource : true) &&
    (filterCost ? p.costType === filterCost : true) &&
    (filterDate ? p.date === filterDate : true)
  );

  const exportCSV = () => {
    const rows = [
      ["Vendor", "Amount", "Source", "CostType", "Status", "Date"],
      ...filtered.map(p => [p.vendor, p.amount, p.source, p.costType, p.status, p.date])
    ];

    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv]);
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "payments.csv";
    a.click();
  };

  return (
    <div>
      {/* Filters */}
      <div className="flex gap-3 mt-4">
        <input placeholder="Search..." className="border p-2"
          onChange={e => setSearch(e.target.value)} />

        <input type="date" className="border p-2"
          onChange={e => setFilterDate(e.target.value)} />

        <select onChange={e => setFilterSource(e.target.value)} className="border p-2">
          <option value="">Source</option>
          <option>Bank</option>
          <option>Cash</option>
        </select>

        <select onChange={e => setFilterCost(e.target.value)} className="border p-2">
          <option value="">Cost Type</option>
          <option>Material</option>
          <option>Labor</option>
        </select>

        <button onClick={exportCSV} className="bg-green-500 text-white px-3 rounded">
          Export CSV
        </button>
      </div>

      {/* Table */}
      <table className="w-full mt-4 border">
        <thead className="bg-gray-200">
          <tr>
            <th>Vendor</th>
            <th>Amount</th>
            <th>Source</th>
            <th>Cost</th>
            <th>Status</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {filtered.map(p => (
            <tr key={p.id} className="text-center border">
              <td>{p.vendor}</td>
              <td>{p.amount}</td>
              <td>{p.source}</td>
              <td>{p.costType}</td>
              <td>{p.status}</td>
              <td>{p.date}</td>
              <td>
                <button onClick={() => editPayment(p)} className="text-blue-500">Edit</button>
                <button onClick={() => deletePayment(p.id)} className="text-red-500 ml-2">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PaymentTable;