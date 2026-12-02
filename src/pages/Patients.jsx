import React, { useState, useEffect } from "react";
import { Users, History } from "lucide-react";
import { fetchPatientAppointments, fetchDates, fetchAppointments } from "../api";

function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return 0;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3] ? match[3].toUpperCase() : null;
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export default function Patients() {
  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Load the dates that have appointments (newest first), same as the Appointments page
  useEffect(() => {
    fetchDates()
      .then((data) => {
        if (data.dates && data.dates.length > 0) {
          setDates(data.dates);
          setSelectedDate(data.dates[0]);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Error fetching dates:", err);
        setLoading(false);
      });
  }, []);

  // Patients with an appointment on the selected date, ordered by appointment time
  useEffect(() => {
    if (!selectedDate) return;
    setLoading(true);
    fetchAppointments(selectedDate)
      .then((data) => {
        const rows = (data.appointments || [])
          .slice()
          .sort((a, b) => parseTimeToMinutes(a.appointmentTime) - parseTimeToMinutes(b.appointmentTime))
          .map((a) => ({
            id: a.patientId,
            appointmentId: a.id,
            fullName: a.patientName,
            phone: a.phone,
            appointmentTime: a.appointmentTime,
            provider: a.provider,
            status: a.status,
          }));
        setPatients(rows);
      })
      .catch((err) => console.error("Error fetching patients for date:", err))
      .finally(() => setLoading(false));
  }, [selectedDate]);

  const openHistoryModal = async (patient) => {
    setSelectedPatient(patient);
    setHistoryLoading(true);
    try {
      const data = await fetchPatientAppointments(patient.id);
      setHistory(data || []);
    } catch (err) {
      console.error("Error fetching patient history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-sm">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Patient Directory & Audit Trails</h2>
            <p className="text-xs text-slate-500">Complete historical records for all patient reminders</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Select Date:</label>
          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold text-blue-700 focus:outline-none focus:border-blue-500 shadow-sm"
          >
            {dates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <span className="text-xs font-mono text-slate-500">{patients.length} Patients</span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Reminder Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading patients from MongoDB...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {selectedDate
                      ? `No patients have appointments on ${selectedDate}.`
                      : "No patient records stored in MongoDB yet. Upload a CSV to import records."}
                  </td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.appointmentId} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{p.fullName}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{p.phone}</td>
                    <td className="py-3 px-4 font-mono text-blue-700 font-semibold">{p.appointmentTime}</td>
                    <td className="py-3 px-4 text-slate-600">{p.provider}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          p.status === "SENT"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : p.status === "FAILED"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : p.status === "SKIPPED"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : p.status === "NEEDS_REVIEW"
                            ? "bg-orange-50 text-orange-700 border border-orange-200"
                            : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openHistoryModal(p)}
                        className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors flex items-center gap-1 ml-auto shadow-sm"
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>View History</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PATIENT HISTORY MODAL */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedPatient.fullName}</h3>
                <p className="text-xs font-mono text-slate-500">{selectedPatient.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold"
              >
                Close ✕
              </button>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Appointment Reminder Audit Log
              </h4>

              {historyLoading ? (
                <p className="text-xs text-slate-500 py-4 text-center">Loading appointment history...</p>
              ) : history.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No appointments recorded for this patient.</p>
              ) : (
                history.map((att) => (
                  <div key={att.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-700">{att.appointmentDate} at {att.appointmentTime}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {new Date(att.updatedAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          att.status === "SENT" || att.status === "CONFIRMED"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : att.status === "FAILED" || att.status === "NEEDS_REVIEW"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {att.status}
                      </span>

                      {att.statusReason && (
                        <span className="text-rose-600 font-mono text-[10px]">{att.statusReason}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
