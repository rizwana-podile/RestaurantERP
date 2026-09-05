import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNotifications } from '../context/NotificationContext';
import { Badge, EmptyState } from '../components/common/CommonComponents';
import { Clock, CheckCircle, LogIn, LogOut, Calendar } from 'lucide-react';

export const AttendancePage = () => {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);

  const { showToast } = useNotifications();

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const [attRes, empRes] = await Promise.all([
        api.get(`/attendance?date=${dateFilter}`),
        api.get('/employees')
      ]);
      if (attRes.data.success) setAttendance(attRes.data.data);
      if (empRes.data.success) setEmployees(empRes.data.data);
    } catch (err) {
      showToast('Failed to load attendance logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [dateFilter]);

  const handleCheckIn = async (employeeId) => {
    try {
      const res = await api.post('/attendance/check-in', { employeeId });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        fetchAttendance();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Check-in failed', 'error');
    }
  };

  const handleCheckOut = async (employeeId) => {
    try {
      const res = await api.post('/attendance/check-out', { employeeId });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        fetchAttendance();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Check-out failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Clock className="w-5 h-5 text-amber-500" />
            <span>Staff Attendance & Working Shifts</span>
          </h1>
          <p className="text-xs text-slate-500">Daily check-in / check-out records and total working hours calculation</p>
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs"
          />
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department / Position</th>
                <th className="py-3 px-4">Check-In Time</th>
                <th className="py-3 px-4">Check-Out Time</th>
                <th className="py-3 px-4">Hours</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Clock Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">Loading attendance...</td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center">
                    <EmptyState title="No employees found" />
                  </td>
                </tr>
              ) : (
                employees.map((emp) => {
                  const record = attendance.find((a) => a.employeeId?._id === emp._id || a.employeeId === emp._id);
                  const isCheckedIn = record?.checkInTime && !record?.checkOutTime;
                  const isCompleted = record?.checkInTime && record?.checkOutTime;

                  return (
                    <tr key={emp._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900">{emp.name}</span>
                        <span className="block text-[10px] text-slate-400 font-mono">{emp.employeeId}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium">
                        {emp.position} ({emp.department})
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                        {record?.checkInTime || '--:--'}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                        {record?.checkOutTime || '--:--'}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {record?.workingHours ? `${record.workingHours} hrs` : '--'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={record?.status === 'Present' ? 'success' : 'neutral'}>
                          {record?.status || 'Not Checked In'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {!record ? (
                          <button
                            onClick={() => handleCheckIn(emp._id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center space-x-1"
                          >
                            <LogIn className="w-3 h-3" />
                            <span>Clock In</span>
                          </button>
                        ) : isCheckedIn ? (
                          <button
                            onClick={() => handleCheckOut(emp._id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold inline-flex items-center space-x-1"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Clock Out</span>
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">Shift Completed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};