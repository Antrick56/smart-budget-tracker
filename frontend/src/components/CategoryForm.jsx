import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function CategoryForm({ onSaved, editData, onCancel }) {
  const [form, setForm] = useState({ name: '', type: 'expense' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editData) {
      setForm({ name: editData.name || '', type: editData.type || 'expense' });
    }
  }, [editData]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editData) {
        await api.put(`/categories/${editData.id}`, form);
        toast.success('Category updated!');
      } else {
        await api.post('/categories', form);
        toast.success('Category created!');
      }
      setForm({ name: '', type: 'expense' });
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
          Category Name
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          placeholder="e.g. Groceries, Freelance, Utilities"
          className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6] transition-all"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
          Category Type
        </label>
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className="w-full bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6] transition-all"
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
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
          className="px-5 py-2 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 text-white rounded-xl text-sm font-semibold shadow-sm transition-all disabled:opacity-50 active:scale-[0.98]"
        >
          {submitting ? 'Saving...' : editData ? 'Update Category' : 'Create Category'}
        </button>
      </div>
    </form>
  );
}
