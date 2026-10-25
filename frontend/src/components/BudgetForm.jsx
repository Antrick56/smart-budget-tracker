import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

export default function BudgetForm({ onSaved, editData, onCancel, defaultMonth, defaultYear }) {
  const { currencySymbol } = usePreferences();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    category_id: editData?.category_id !== undefined ? editData.category_id : '',
    limit_amount: editData?.limit_amount !== undefined ? editData.limit_amount : '',
    month: editData?.month !== undefined ? editData.month : (defaultMonth || new Date().getMonth() + 1),
    year: editData?.year !== undefined ? editData.year : (defaultYear || new Date().getFullYear()),
  });
  const [loading, setLoading] = useState(false);
  const [catLoading, setCatLoading] = useState(true);

  useEffect(() => {
    async function loadCategories() {
      setCatLoading(true);
      try {
        const res = await api.get('/categories');
        const expenseCats = (res.data.data || []).filter((c) => c.type === 'expense');
        setCategories(expenseCats);
        if (!editData && expenseCats.length > 0 && !form.category_id) {
          setForm((prev) => ({ ...prev, category_id: expenseCats[0].id }));
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load expense categories');
      } finally {
        setCatLoading(false);
      }
    }
    loadCategories();
  }, [editData]);

  useEffect(() => {
    if (editData) {
      setForm({
        category_id: editData.category_id !== undefined ? editData.category_id : '',
        limit_amount: editData.limit_amount !== undefined ? editData.limit_amount : '',
        month: editData.month !== undefined ? editData.month : (defaultMonth || new Date().getMonth() + 1),
        year: editData.year !== undefined ? editData.year : (defaultYear || new Date().getFullYear()),
      });
    }
  }, [editData, defaultMonth, defaultYear]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (
      !form.category_id ||
      form.limit_amount === '' ||
      form.limit_amount === null ||
      form.limit_amount === undefined ||
      !form.month ||
      !form.year
    ) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const parsedLimit = parseFloat(form.limit_amount);
    if (isNaN(parsedLimit) || parsedLimit < 0) {
      toast.error('Please enter a valid non-negative limit amount.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        category_id: parseInt(form.category_id, 10),
        limit_amount: parsedLimit,
        month: Number(form.month),
        year: Number(form.year),
      };
      if (editData) {
        await api.put(`/budgets/${editData.id}`, payload);
        toast.success('Budget updated successfully!');
      } else {
        await api.post('/budgets', payload);
        toast.success('Budget created successfully!');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving budget');
    } finally {
      setLoading(false);
    }
  }

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const currentYear = new Date().getFullYear();
  const yearsSet = new Set([currentYear - 2, currentYear - 1, currentYear, currentYear + 1, currentYear + 2]);
  if (form.year) yearsSet.add(Number(form.year));
  const years = Array.from(yearsSet).sort((a, b) => a - b);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
          Category
        </label>
        {catLoading ? (
          <div className="text-xs text-[#71717A] py-2 flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="text-xs text-[#FB7185] bg-[#FB7185]/10 p-3 rounded-xl border border-[#FB7185]/30">
            No expense categories found. Please create an expense category in Categories first.
          </div>
        ) : (
          <select
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all"
            required
          >
            <option value="">Select Expense Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
          Monthly Limit Cap ({currencySymbol})
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#71717A] font-semibold text-sm">
            {currencySymbol}
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="5000.00"
            value={form.limit_amount}
            onChange={(e) => setForm({ ...form, limit_amount: e.target.value })}
            className="w-full pl-8 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
            Month
          </label>
          <select
            value={form.month}
            onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
            className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all"
            required
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
            Year
          </label>
          <select
            value={form.year}
            onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all"
            required
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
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
          disabled={loading || (categories.length === 0 && !editData)}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 rounded-xl shadow-sm transition-all disabled:opacity-50 active:scale-[0.98]"
        >
          {loading ? 'Saving...' : editData ? 'Update Budget' : 'Set Budget'}
        </button>
      </div>
    </form>
  );
}

