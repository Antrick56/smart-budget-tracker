import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';
import { FormField, Input, Select, Button } from './ui';

const MONTHS = [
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
    const controller = new AbortController();
    async function loadCategories() {
      setCatLoading(true);
      try {
        const res = await api.get('/categories', { signal: controller.signal });
        const expenseCats = (res.data.data || []).filter((c) => c.type === 'expense');
        setCategories(expenseCats);
        if (!editData && expenseCats.length > 0) {
          setForm((prev) => (prev.category_id ? prev : { ...prev, category_id: expenseCats[0].id }));
        }
      } catch (err) {
        if (controller.signal.aborted || err.name === 'CanceledError') return;
        toast.error(err.response?.data?.message || 'Failed to load expense categories', {
          id: 'expense-categories-fetch-error',
        });
      } finally {
        if (!controller.signal.aborted) {
          setCatLoading(false);
        }
      }
    }
    loadCategories();
    return () => controller.abort();
  }, [editData]);

  useEffect(() => {
    if (editData) {
      setForm({
        category_id: editData.category_id !== undefined ? editData.category_id : '',
        limit_amount: editData.limit_amount !== undefined ? editData.limit_amount : '',
        month: editData.month !== undefined ? editData.month : (defaultMonth || new Date().getMonth() + 1),
        year: editData.year !== undefined ? editData.year : (defaultYear || new Date().getFullYear()),
      });
    } else {
      setForm({
        category_id: '',
        limit_amount: '',
        month: defaultMonth || new Date().getMonth() + 1,
        year: defaultYear || new Date().getFullYear(),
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
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      toast.error('Please enter a positive limit amount greater than 0.');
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

  const currentYear = new Date().getFullYear();
  const yearsSet = new Set([currentYear - 2, currentYear - 1, currentYear, currentYear + 1, currentYear + 2]);
  if (form.year) yearsSet.add(Number(form.year));
  const years = Array.from(yearsSet).sort((a, b) => a - b);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="Expense Category" htmlFor="budget-category" required>
        {catLoading ? (
          <div className="text-xs text-[#9494A6] py-2 flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="text-xs text-[#FB7185] bg-[#FB7185]/10 p-3 rounded-xl border border-[#FB7185]/30">
            No expense categories found. Create an expense category first.
          </div>
        ) : (
          <Select
            id="budget-category"
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            required
          >
            <option value="">Select Expense Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField label={`Monthly Limit Cap (${currencySymbol})`} htmlFor="budget-limit" required>
        <Input
          id="budget-limit"
          type="number"
          step="0.01"
          min="0.01"
          prefix={currencySymbol}
          placeholder="5000.00"
          value={form.limit_amount}
          onChange={(e) => setForm({ ...form, limit_amount: e.target.value })}
          required
        />
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Month" htmlFor="budget-month" required>
          <Select
            id="budget-month"
            value={form.month}
            onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
            required
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Year" htmlFor="budget-year" required>
          <Select
            id="budget-year"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            className="tabular-nums"
            required
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2038]">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading} disabled={categories.length === 0 && !editData}>
          {loading ? 'Saving...' : editData ? 'Update Budget' : 'Set Budget'}
        </Button>
      </div>
    </form>
  );
}
