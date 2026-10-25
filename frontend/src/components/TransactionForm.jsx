import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

export default function TransactionForm({ onSaved, editData, onCancel }) {
  const { currencySymbol } = usePreferences();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    category_id: '',
    amount: '',
    type: 'expense',
    note: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/categories')
      .then((r) => {
        setCategories(r.data?.data || []);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Failed to load categories.');
      });
  }, []);

  useEffect(() => {
    if (editData) {
      setForm({
        category_id: editData.category_id || '',
        amount: editData.amount || '',
        type: editData.type || 'expense',
        note: editData.note || '',
        date: editData.date ? editData.date.split('T')[0] : '',
      });
    }
  }, [editData]);

  const filteredCategories = categories.filter((c) => c.type === form.type);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      // Reset category when type changes
      if (name === 'type') updated.category_id = '';
      return updated;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const catId = parseInt(form.category_id, 10);
    if (isNaN(catId) || catId <= 0) {
      toast.error('Please select a valid category.');
      return;
    }

    const amt = parseFloat(form.amount);
    if (isNaN(amt) || amt <= 0) {
      toast.error('Please enter an amount greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        amount: amt,
        category_id: catId,
        note: form.note ? form.note.trim() : null,
      };
      if (editData) {
        await api.put(`/transactions/${editData.id}`, payload);
        toast.success('Transaction updated!');
      } else {
        await api.post('/transactions', payload);
        toast.success('Transaction created!');
      }
      setForm({ category_id: '', amount: '', type: 'expense', note: '', date: new Date().toISOString().split('T')[0] });
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save transaction.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Type */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">Type</label>
          <select
            name="type"
            value={form.type}
            onChange={handleChange}
            className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">Category</label>
          <select
            name="category_id"
            value={form.category_id}
            onChange={handleChange}
            required
            className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
          >
            <option value="">
              {filteredCategories.length === 0 ? `No ${form.type} categories available` : 'Select category'}
            </option>
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {filteredCategories.length === 0 && (
            <p className="text-xs text-[#FBBF24] mt-1">
              No {form.type} categories found. Please create one on the{' '}
              <a href="/categories" className="underline font-medium text-[#A855F7] hover:text-[#EC4899]">
                Categories page
              </a>{' '}
              first.
            </p>
          )}
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">Amount ({currencySymbol})</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#71717A] font-semibold text-sm">
              {currencySymbol}
            </span>
            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              required
              min="0.01"
              step="0.01"
              placeholder="0.00"
              className="w-full pl-8 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
            />
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
            className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
          />
        </div>
      </div>

      {/* Note */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">Note (Optional)</label>
        <input
          type="text"
          name="note"
          value={form.note}
          onChange={handleChange}
          placeholder="e.g. Weekly supermarket groceries, monthly stipend"
          className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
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
          disabled={submitting}
          className="px-5 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white rounded-xl text-sm font-semibold shadow-glow-purple transition-all disabled:opacity-50 active:scale-95"
        >
          {submitting ? 'Saving...' : editData ? 'Update Transaction' : 'Record Transaction'}
        </button>
      </div>
    </form>
  );
}
