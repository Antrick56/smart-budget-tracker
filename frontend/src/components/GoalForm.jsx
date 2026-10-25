
import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

export default function GoalForm({ onSaved, editData, onCancel }) {
  const { currencySymbol } = usePreferences();
  const [form, setForm] = useState({
    name: editData?.name || '',
    target_amount: editData?.target_amount !== undefined && editData?.target_amount !== null ? editData.target_amount : '',
    current_amount: editData?.current_amount !== undefined && editData?.current_amount !== null ? editData.current_amount : '',
    target_date: editData?.target_date ? editData.target_date.split('T')[0] : '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editData) {
      setForm({
        name: editData.name || '',
        target_amount: editData.target_amount !== undefined && editData.target_amount !== null ? editData.target_amount : '',
        current_amount: editData.current_amount !== undefined && editData.current_amount !== null ? editData.current_amount : '',
        target_date: editData.target_date ? editData.target_date.split('T')[0] : '',
      });
    }
  }, [editData]);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      toast.error('Please enter a goal name.');
      return;
    }

    const targetVal = parseFloat(form.target_amount);
    if (isNaN(targetVal) || targetVal <= 0) {
      toast.error('Please enter a valid target amount greater than 0.');
      return;
    }

    const currentVal = form.current_amount !== '' && form.current_amount !== null && form.current_amount !== undefined
      ? parseFloat(form.current_amount)
      : 0;

    if (isNaN(currentVal) || currentVal < 0) {
      toast.error('Current saved amount cannot be negative.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: cleanName,
        target_amount: targetVal,
        current_amount: currentVal,
        target_date: form.target_date || null,
      };

      if (editData) {
        await api.put(`/goals/${editData.id}`, payload);
        toast.success('Goal updated successfully!');
      } else {
        await api.post('/goals', payload);
        toast.success('Goal created successfully!');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving goal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
          Goal Name
        </label>
        <input
          type="text"
          placeholder="e.g. Emergency Fund, New Laptop, Holiday Trip"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
            Target Amount ({currencySymbol})
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#71717A] font-semibold text-sm">
              {currencySymbol}
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="50000.00"
              value={form.target_amount}
              onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
              className="w-full pl-8 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
            Initial Saved ({currencySymbol})
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#71717A] font-semibold text-sm">
              {currencySymbol}
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={form.current_amount}
              onChange={(e) => setForm({ ...form, current_amount: e.target.value })}
              className="w-full pl-8 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
          Target Completion Date (Optional)
        </label>
        <input
          type="date"
          value={form.target_date}
          onChange={(e) => setForm({ ...form, target_date: e.target.value })}
          className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2038]">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] rounded-xl transition-all"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 rounded-xl shadow-sm transition-all disabled:opacity-50 active:scale-[0.98]"
        >
          {loading ? 'Saving...' : editData ? 'Update Goal' : 'Create Goal'}
        </button>
      </div>
    </form>
  );
}

